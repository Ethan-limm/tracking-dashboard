# Tracking Dashboard, Design

Built for the client. Replaces a disconnected Notion + Google Sheets workflow with one unified web app.

## Problem

The operator's current setting-tracking is split across:
1. A Notion board (**CRM / Setter Interface**), kanban that gets updated manually
2. A Google Sheets dashboard (**Tracking sheet template**), KPIs + ratios

They're disconnected. Data is inconsistent. There's no real visibility into where leads break down in the funnel. One website unifies all three: input → pipeline → analytics.

## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind + shadcn/ui
- Supabase (Postgres + Storage + Realtime)
- No auth, open URL
- Vercel deploy + Supabase cloud

## Three views, one app

### `/input`, the operator's data-entry table

Columns (cut down from the existing sheet, Platform and Notes removed):

| Column | Type | Notes |
|---|---|---|
| Full Name | text | required |
| Profile Link | url | Instagram URL |
| Lead Type | enum | `inbound` \| `warm_outbound` |
| First Contact Date | date | "reached out" if outbound; "they reached out" if inbound |
| Booking Link Sent | date | nullable |
| Call Booked | date | nullable |
| Follow Ups | int | counter |
| Asset Consumed | bool | checkbox |
| Subniche | text | optional |
| Last Contact | date | nullable |

Adding a row here auto-creates a pipeline card in **Outbound** or **Inbound** (depending on lead type).

### `/pipeline`, Color-coded kanban

Stages (in order, with the Follow Up ↔ Call Proposed swap applied):

1. **WARM OUTBOUND** (orange) / **INBOUND** (blue), created when a row is added in /input
2. **BUILDING RAPPORT** (teal)
3. **DISCOVERY / PROBING** (green)
4. **PROBLEM AWARENESS** (purple)
5. **CALL PROPOSED** (amber)
6. **FOLLOW UP** (pink)
7. **CALL BOOKED** (green) 🚀
8. **CLOSED** (dark green)
9. **BROKE** (gray), didn't close

Card shows: Name, first-contact date, profile link (auto from /input), $ amount (if Closed), lead-type tag.

Transitions:
- **Auto-advance** when key dates fill in /input: Booking Link Sent date → moves to FOLLOW UP if not already past it; Call Booked date → moves to CALL BOOKED.
- **Manual drag-and-drop** for subjective stages (Rapport, Discovery, Problem Awareness, Call Proposed, Closed, Broke).

Click card → `/leads/[id]` detail view with Notes + Pictures.

### `/leads/[id]`, Per-lead detail

- Title card (auto): Name, profile link, lead type
- Notes (rich text or plain textarea)
- Pictures (Supabase Storage, only shown once stage = Call Booked or later)
- Full timeline of stage changes
- Quick stage selector

### `/`, Dashboard (default landing)

**Time presets** (4 + custom): Daily · Weekly · Bi-weekly · 30 Days · Custom range

**Headline metrics** (lettered A-K, matching the existing sheet):

- (A) Reached Out
- (B) Responded
- (C) Reply
- (D) Booking Link Sent
- (E) Asset Consumed
- (F) Call Booked 🚀
- (G) Follow Ups
- (H) Unqualified
- (I) Closed / Won
- (J) Deal
- (K) Cash Collected

Split # **Inbound** vs # **Outbound** prominently.

**Ratios** (preserving the existing sheet's identifiers):
- **PRR** = B / A (Pitch Response Rate)
- **QCR** = C / A
- **BRR** = D / A (Booking Rate)
- **ABR** = F / A (Appointment Booking Rate)

**Funnel viz** ("tracking the conversation"):
Horizontal funnel bar showing % of leads that reached each stage. Drop-off between stages highlighted so weak points are easy to spot. Click a stage to see the convos that died there → opens a list of lead cards filtered to that stage in the timeframe.

**Cash Collected breakdown**: total + filter toggle (1-on-1 / Group / All).

## Schema (Supabase)

```sql
create type lead_type as enum ('inbound', 'warm_outbound');
create type stage as enum (
  'outbound', 'inbound',
  'building_rapport', 'discovery', 'problem_awareness',
  'call_proposed', 'follow_up', 'call_booked',
  'closed', 'broke'
);
create type close_type as enum ('one_on_one', 'group');

create table leads (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  profile_link text,
  lead_type lead_type not null,
  stage stage not null default 'outbound',
  first_contact_date date,
  booking_link_sent_date date,
  call_booked_date date,
  follow_ups int default 0,
  asset_consumed bool default false,
  subniche text,
  last_contact date,
  notes text,
  deal_amount numeric,
  cash_collected numeric,
  close_type close_type,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table lead_pictures (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  storage_path text not null,
  created_at timestamptz default now()
);
```

Realtime subscription on `leads` table, when /input is edited, /pipeline and / refresh automatically.

## Visual design

- Dark background (~`#191919` Notion-like)
- Hero image: Greek ruins (Parthenon-style) at top of pipeline view
- Stage column tints: orange/teal/green/purple/pink/amber/green-dark/gray
- shadcn typography with slightly off-white text (~`#E5E5E5`)
- Top nav: tabs for `Dashboard` · `Pipeline` · `Input` (Dashboard is default)

## Out of scope (today)

- Multi-tenant / multiple clients (single workspace for now)
- Notifications / Slack hooks
- Mobile-native (web mobile-responsive only)
- Auth / per-user attribution
- CSV import from existing Notion (manual migration via /input)
