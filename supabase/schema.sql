-- Tracking Dashboard schema. Safe to re-run.
-- Run this once in your Supabase project's SQL Editor.

-- Types (skip if they already exist)
do $$ begin
  if not exists (select 1 from pg_type where typname = 'lead_type') then
    create type lead_type as enum ('inbound', 'warm_outbound', 'self_book_dial', 'outbound_dial');
  end if;
  if not exists (select 1 from pg_type where typname = 'stage') then
    create type stage as enum (
      'outbound','inbound','building_rapport','discovery','problem_awareness',
      'call_proposed','follow_up','call_booked','closed','broke'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'close_type') then
    create type close_type as enum ('one_on_one', 'group');
  end if;
  if not exists (select 1 from pg_type where typname = 'conversation_start') then
    create type conversation_start as enum ('inbound', 'outbound');
  end if;
  if not exists (select 1 from pg_type where typname = 'lead_category') then
    create type lead_category as enum ('aspiring', 'current');
  end if;
  -- Dialing pipeline. A lead enters at 'application_submitted'.
  if not exists (select 1 from pg_type where typname = 'dial_stage') then
    create type dial_stage as enum (
      'application_submitted','call_booked','no_answer_1','texted_with_response','follow_up',
      'triage_delete_book','closed_deal','no_close','no_show','follow_up_no_close'
    );
  end if;
end $$;

-- Migration for projects created before the dial lead sources existed.
alter type lead_type add value if not exists 'self_book_dial';
alter type lead_type add value if not exists 'outbound_dial';
alter type dial_stage add value if not exists 'texted_with_response' after 'no_answer_1';

-- Tables
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  profile_link text,
  lead_type lead_type not null,
  stage stage not null default 'outbound',
  first_contact_date date,
  booking_link_sent_date date,
  call_booked_date date,
  follow_ups int not null default 0,
  asset_consumed bool not null default false,
  subniche text,
  last_contact date,
  notes text,
  -- Structured lead-detail sections that replace the freeform Notes field.
  conversation_start conversation_start,
  lead_background_info text,
  asset_consumed_which text,
  lead_category lead_category,
  current_pains text,
  big_problem text,
  objections text,
  deal_amount numeric,
  cash_collected numeric,
  close_type close_type,
  -- Dial leads: lead answered / engaged on the dial (drives "Responded").
  responded bool not null default false,
  -- Dial leads: lead confirmed they'll show to the booked call.
  confirmed_show bool not null default false,
  -- Dialing pipeline; null = not in dialing yet.
  dial_stage dial_stage,
  dial_entered_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migration for projects created before the dialing pipeline existed.
alter table leads add column if not exists dial_stage dial_stage;
alter table leads add column if not exists dial_entered_date date;
alter table leads add column if not exists responded bool not null default false;
alter table leads add column if not exists confirmed_show bool not null default false;

create index if not exists leads_stage_idx          on leads (stage);
create index if not exists leads_dial_stage_idx     on leads (dial_stage);
create index if not exists leads_lead_type_idx      on leads (lead_type);
create index if not exists leads_first_contact_idx  on leads (first_contact_date);

create table if not exists lead_pictures (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- EOD entries: replaces the Discord end-of-day message.
create table if not exists eod_entries (
  id uuid primary key default gen_random_uuid(),
  setter_name text not null,
  date date not null,
  outbound int not null default 0,
  inbound int not null default 0,
  new_leads int not null default 0,
  calls_pitched int not null default 0,
  calls_booked_count int not null default 0,
  calls_booked_note text,
  qualified_calls text,
  dm_closes text,
  support text,
  day_rating int check (day_rating between 1 and 5),
  reflection text,
  created_at timestamptz not null default now()
);

create index if not exists eod_entries_date_idx on eod_entries (date desc);

-- Row Level Security with open policies (re-runnable: drop-then-create)
alter table leads enable row level security;
alter table lead_pictures enable row level security;
alter table eod_entries enable row level security;

drop policy if exists "open_read"   on leads;
drop policy if exists "open_insert" on leads;
drop policy if exists "open_update" on leads;
drop policy if exists "open_delete" on leads;
drop policy if exists "pics_open_read"   on lead_pictures;
drop policy if exists "pics_open_insert" on lead_pictures;
drop policy if exists "pics_open_delete" on lead_pictures;
drop policy if exists "eod_open_read"   on eod_entries;
drop policy if exists "eod_open_insert" on eod_entries;
drop policy if exists "eod_open_update" on eod_entries;
drop policy if exists "eod_open_delete" on eod_entries;

create policy "open_read"   on leads for select using (true);
create policy "open_insert" on leads for insert with check (true);
create policy "open_update" on leads for update using (true);
create policy "open_delete" on leads for delete using (true);

create policy "pics_open_read"   on lead_pictures for select using (true);
create policy "pics_open_insert" on lead_pictures for insert with check (true);
create policy "pics_open_delete" on lead_pictures for delete using (true);

create policy "eod_open_read"   on eod_entries for select using (true);
create policy "eod_open_insert" on eod_entries for insert with check (true);
create policy "eod_open_update" on eod_entries for update using (true);
create policy "eod_open_delete" on eod_entries for delete using (true);

-- Realtime: add tables to the supabase_realtime publication.
-- Silently skip if already added or publication missing.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table leads;       exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table eod_entries; exception when duplicate_object then null; end;
  end if;
end $$;
