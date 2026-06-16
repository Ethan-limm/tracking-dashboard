"use client";

import { useEffect, useState } from "react";
import { useEodEntries, addEod, deleteEod, newEodDraft } from "@/lib/eod-store";
import { useLeads } from "@/lib/leads-store";
import type { EodEntry } from "@/lib/types";
import { LEAD_TYPE_META } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { Trash2, Check, Star, Sparkles } from "lucide-react";
import { BRANDING } from "@/config/branding";

export default function EodPage() {
  const { entries } = useEodEntries();
  const { leads } = useLeads();
  const [draft, setDraft] = useState<EodEntry>(() => newEodDraft());
  const [autoFilled, setAutoFilled] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // Auto-populate inbound + outbound counts from leads tagged today,
  // so you don't have to re-type them.
  useEffect(() => {
    if (!leads.length || autoFilled) return;
    const today = draft.date;
    const todays = leads.filter((l) => l.first_contact_date === today);
    if (todays.length === 0) return;
    const outbound = todays.filter((l) => LEAD_TYPE_META[l.lead_type].direction === "outbound").length;
    const inbound = todays.filter((l) => LEAD_TYPE_META[l.lead_type].direction === "inbound").length;
    if (outbound + inbound > 0) {
      setDraft((d) => ({ ...d, outbound, inbound, new_leads: todays.length }));
      setAutoFilled(true);
    }
  }, [leads, draft.date, autoFilled]);

  const onSubmit = async () => {
    setSubmitting(true);
    await addEod({ ...draft, created_at: new Date().toISOString() });
    setDraft(newEodDraft());
    setAutoFilled(false);
    setJustSaved(true);
    setSubmitting(false);
    setTimeout(() => setJustSaved(false), 2500);
  };

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="pointer-events-none absolute inset-0 bg-grid bg-grid bg-grid-fade opacity-30" />
        <div className="pointer-events-none absolute inset-x-0 -top-24 h-48 bg-gradient-to-b from-brand/10 via-brand/5 to-transparent" />
        <div className="relative mx-auto max-w-[1400px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            <span className="font-mono text-[13px] uppercase tracking-[0.12em] text-muted-foreground tabular-nums">
              {new Date().toISOString().slice(0, 10)}
            </span>
          </div>
          <h1 className="text-[2rem] font-semibold tracking-[-0.03em] leading-[1.05] md:text-[2.5rem]">
            End of day
          </h1>
          <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-muted-foreground">
            {`${BRANDING.name}: log today's setting activity.`} Numbers roll up into the dashboard. Replaces
            the Discord EOD message.
          </p>
        </div>
      </section>

      <main className="mx-auto grid max-w-[1400px] gap-6 px-4 py-6 sm:gap-10 sm:px-6 sm:py-10 lg:px-8 lg:grid-cols-[1fr_420px]">
        {/* Form */}
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-4 shadow-subtle sm:p-6">
            <div className="mb-5 flex items-center gap-2">
              <span className="section-eyebrow">Today&apos;s numbers</span>
              <div className="h-px flex-1 bg-border" />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 md:grid-cols-3">
              <Field label="Setter">
                <input
                  value={draft.setter_name}
                  onChange={(e) => setDraft({ ...draft, setter_name: e.target.value })}
                  className="w-full"
                />
              </Field>
              <Field label="Date">
                <input
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  className="w-full"
                />
              </Field>
              <div className="hidden md:block" />
              <NumField
                label="Outbound"
                value={draft.outbound}
                onChange={(n) => {
                  setAutoFilled(true);
                  setDraft({ ...draft, outbound: n });
                }}
                hint={autoFilled ? "Auto from tagged leads" : "DMs sent"}
                autoFilled={autoFilled}
              />
              <NumField
                label="Inbound"
                value={draft.inbound}
                onChange={(n) => {
                  setAutoFilled(true);
                  setDraft({ ...draft, inbound: n });
                }}
                hint={autoFilled ? "Auto from tagged leads" : "DMs received"}
                autoFilled={autoFilled}
              />
              <NumField label="New leads" value={draft.new_leads} onChange={(n) => setDraft({ ...draft, new_leads: n })} hint="Net new convos" />
              <NumField label="Calls pitched" value={draft.calls_pitched} onChange={(n) => setDraft({ ...draft, calls_pitched: n })} />
              <NumField label="Calls booked" value={draft.calls_booked_count} onChange={(n) => setDraft({ ...draft, calls_booked_count: n })} accent />
              <div className="hidden md:block" />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-subtle sm:p-6">
            <div className="mb-5 flex items-center gap-2">
              <span className="section-eyebrow">Context & detail</span>
              <div className="h-px flex-1 bg-border" />
            </div>
            <div className="space-y-5">
              <Field label="Calls booked — note">
                <textarea
                  rows={2}
                  value={draft.calls_booked_note}
                  onChange={(e) => setDraft({ ...draft, calls_booked_note: e.target.value })}
                  placeholder="e.g., 2 confirmed, 1 waiting to book in, 1 GC needed support…"
                  className="w-full"
                />
              </Field>
              <Field label="Qualified calls">
                <input
                  value={draft.qualified_calls}
                  onChange={(e) => setDraft({ ...draft, qualified_calls: e.target.value })}
                  placeholder="Notes or count"
                  className="w-full"
                />
              </Field>
              <Field label="DM closes">
                <textarea
                  rows={2}
                  value={draft.dm_closes}
                  onChange={(e) => setDraft({ ...draft, dm_closes: e.target.value })}
                  placeholder="e.g., 0, few pending. Need to keep following up."
                  className="w-full"
                />
              </Field>
              <Field label="Support needed?">
                <input
                  value={draft.support}
                  onChange={(e) => setDraft({ ...draft, support: e.target.value })}
                  placeholder="N/A or describe what you need"
                  className="w-full"
                />
              </Field>
              <Field label="Rate today">
                <StarRating
                  value={draft.day_rating}
                  onChange={(v) => setDraft({ ...draft, day_rating: v })}
                />
              </Field>
              <Field label="Reflection">
                <textarea
                  rows={3}
                  value={draft.reflection}
                  onChange={(e) => setDraft({ ...draft, reflection: e.target.value })}
                  placeholder="How did today feel? What's the theme of tomorrow?"
                  className="w-full"
                />
              </Field>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            {justSaved && (
              <span className="inline-flex items-center gap-1.5 text-[14px] text-success">
                <Check className="h-3.5 w-3.5" /> EOD submitted
              </span>
            )}
            <button
              onClick={onSubmit}
              disabled={submitting || !draft.setter_name.trim()}
              className="inline-flex items-center gap-1.5 rounded-md bg-brand px-5 py-2.5 text-[15px] font-medium text-brand-foreground transition hover:opacity-90 disabled:opacity-40"
            >
              Submit EOD
            </button>
          </div>
        </div>

        {/* History */}
        <aside className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="section-eyebrow">Recent submissions</span>
            <div className="h-px flex-1 bg-border" />
          </div>
          {entries.length === 0 ? (
            <div className="rounded-lg border border-border bg-card p-6 text-center text-[15px] text-muted-foreground">
              No EOD submissions yet.
            </div>
          ) : (
            entries.map((e) => (
              <article key={e.id} className="rounded-lg border border-border bg-card p-4 shadow-subtle">
                <div className="mb-2 flex items-center justify-between">
                  <div className="text-[15px] font-medium">{e.setter_name}</div>
                  <div className="font-mono text-[13px] tabular-nums text-muted-foreground">
                    {formatDate(e.date)}
                  </div>
                </div>
                <div className="mb-3 grid grid-cols-5 gap-1 text-center">
                  <Stat n={e.outbound} label="Out" />
                  <Stat n={e.inbound} label="In" />
                  <Stat n={e.new_leads} label="New" />
                  <Stat n={e.calls_pitched} label="Pitch" />
                  <Stat n={e.calls_booked_count} label="Book" accent />
                </div>
                {e.day_rating !== null && e.day_rating !== undefined && (
                  <div className="mb-2 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={cn(
                          "h-3 w-3",
                          n <= (e.day_rating ?? 0)
                            ? "fill-warning text-warning"
                            : "text-muted-foreground/30",
                        )}
                      />
                    ))}
                    <span className="ml-1 font-mono text-[12px] tabular-nums text-muted-foreground">
                      {e.day_rating}/5
                    </span>
                  </div>
                )}
                {e.calls_booked_note && (
                  <Detail label="Booking notes" value={e.calls_booked_note} />
                )}
                {e.dm_closes && <Detail label="DM closes" value={e.dm_closes} />}
                {e.reflection && <Detail label="Reflection" value={e.reflection} italic />}
                <button
                  onClick={async () => {
                    if (confirm("Delete this EOD entry?")) await deleteEod(e.id);
                  }}
                  className="mt-3 inline-flex items-center gap-1 text-[13px] text-muted-foreground transition hover:text-brand"
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </article>
            ))
          )}
        </aside>
      </main>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[13px] font-medium uppercase tracking-[0.1em] text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function NumField({
  label,
  value,
  onChange,
  hint,
  accent,
  autoFilled,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  hint?: string;
  accent?: boolean;
  autoFilled?: boolean;
}) {
  return (
    <label
      className={cn(
        "block space-y-1.5 rounded-lg border bg-surface-1 p-3",
        accent ? "border-brand/30" : autoFilled ? "border-info/30" : "border-border",
      )}
    >
      <span className="flex items-baseline justify-between gap-1">
        <span className="text-[13px] font-medium uppercase tracking-[0.1em] text-muted-foreground">{label}</span>
        {hint && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 text-[12px]",
              autoFilled ? "text-info" : "text-muted-foreground/60",
            )}
          >
            {autoFilled && <Sparkles className="h-2.5 w-2.5" />}
            {hint}
          </span>
        )}
      </span>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className={cn(
          "w-full bg-transparent !border-none !p-0 font-mono text-[22px] font-semibold tabular-nums sm:text-[26px]",
          accent && "text-success",
        )}
      />
    </label>
  );
}

function StarRating({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = value !== null && n <= value;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              className={cn(
                "rounded-md p-1.5 transition",
                filled
                  ? "text-warning hover:opacity-80"
                  : "text-muted-foreground/40 hover:text-muted-foreground",
              )}
              aria-label={`${n} of 5 stars`}
            >
              <Star className={cn("h-6 w-6", filled && "fill-current")} />
            </button>
          );
        })}
      </div>
      <span className="font-mono text-[14px] tabular-nums text-muted-foreground">
        {value !== null ? `${value} / 5` : "—"}
      </span>
    </div>
  );
}

function Stat({ n, label, accent }: { n: number; label: string; accent?: boolean }) {
  return (
    <div className="rounded border border-border bg-surface-1 px-1 py-1.5">
      <div className={cn("font-mono text-[16px] font-semibold tabular-nums", accent && "text-success")}>{n}</div>
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}

function Detail({ label, value, italic }: { label: string; value: string; italic?: boolean }) {
  return (
    <div className="border-t border-border py-2 text-[14px]">
      <div className="mb-0.5 text-[12px] uppercase tracking-[0.1em] text-muted-foreground">{label}</div>
      <div className={cn("leading-snug", italic && "italic text-muted-foreground")}>{value}</div>
    </div>
  );
}
