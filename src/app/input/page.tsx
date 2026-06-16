"use client";

import { useState } from "react";
import { useLeads, upsertLead, updateLead, deleteLead, newLeadDefaults, clearAllData } from "@/lib/leads-store";
import { clearAllEod } from "@/lib/eod-store";
import type { Lead, LeadType, Stage } from "@/lib/types";
import { STAGE_META, LEAD_TYPE_META } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Plus, Trash2, RotateCcw, ExternalLink } from "lucide-react";
import Link from "next/link";
import { BRANDING } from "@/config/branding";
import { LeadTypeSelect } from "@/components/LeadTypeSelect";

export default function InputPage() {
  const { leads } = useLeads();
  const [draft, setDraft] = useState<Lead>(() => newLeadDefaults());
  const [saving, setSaving] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const onAdd = async () => {
    if (!draft.full_name.trim() || saving) return;
    const stage: Stage = LEAD_TYPE_META[draft.lead_type].direction === "inbound" ? "inbound" : "outbound";
    // Dial-sourced leads go straight into the Dialing pipeline:
    // Self Book lands on Call Booked (they booked themselves),
    // Outbound Dial lands on Application Submitted (waiting to be dialed).
    const today = new Date().toISOString().slice(0, 10);
    const dialPatch: Partial<Lead> =
      LEAD_TYPE_META[draft.lead_type].channel === "dial"
        ? {
            dial_stage: draft.lead_type === "self_book_dial" ? "call_booked" : "application_submitted",
            dial_entered_date: today,
            ...(draft.lead_type === "self_book_dial" ? { call_booked_date: today } : {}),
          }
        : {};
    setSaving(true);
    setAddError(null);
    try {
      await upsertLead({ ...draft, stage, ...dialPatch });
      setDraft(newLeadDefaults());
    } catch (e) {
      // Surface the real reason instead of silently doing nothing — usually a
      // Supabase schema mismatch (missing column / enum value).
      const msg = e instanceof Error ? e.message : String(e);
      setAddError(msg || "Could not save the lead. Check the database connection.");
    } finally {
      setSaving(false);
    }
  };

  const onPatch = async (id: string, patch: Partial<Lead>) => {
    await updateLead(id, patch);
  };

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="pointer-events-none absolute inset-0 bg-grid bg-grid bg-grid-fade opacity-30" />
        <div className="pointer-events-none absolute inset-x-0 -top-24 h-48 bg-gradient-to-b from-brand/10 via-brand/5 to-transparent" />
        <div className="relative px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="mb-3 flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                <span className="text-[13px] font-semibold uppercase tracking-[0.18em] text-amber-500/90">
                  {BRANDING.workspaceLabel}
                </span>
              </div>
              <h1 className="text-[2rem] font-semibold tracking-[-0.03em] leading-[1.05] md:text-[2.5rem]">
                Input sheet
              </h1>
              <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-muted-foreground">
                Add new leads, edit any field inline. The pipeline and dashboard update from this table.
              </p>
            </div>
            <button
              onClick={async () => {
                if (confirm("Permanently delete every lead and EOD entry? This cannot be undone.")) {
                  await clearAllData();
                  await clearAllEod();
                }
              }}
              className="flex items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 py-1.5 text-[14px] text-muted-foreground transition hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Clear all data
            </button>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-none space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Add row — stacks on mobile, becomes a 12-col grid on md+ */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-subtle sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="section-eyebrow">Add new lead</span>
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-12">
            <input
              className="md:col-span-3"
              placeholder="Full name"
              value={draft.full_name}
              onChange={(e) => setDraft({ ...draft, full_name: e.target.value })}
            />
            <input
              className="md:col-span-4"
              placeholder="Profile link (Instagram URL)"
              value={draft.profile_link ?? ""}
              onChange={(e) => setDraft({ ...draft, profile_link: e.target.value || null })}
            />
            <div className="grid grid-cols-2 gap-2 md:col-span-4 md:contents">
              <LeadTypeSelect
                className="md:col-span-2"
                value={draft.lead_type}
                onChange={(v) => setDraft({ ...draft, lead_type: v })}
              />
              <input
                type="date"
                className="md:col-span-2"
                value={draft.first_contact_date ?? ""}
                onChange={(e) => setDraft({ ...draft, first_contact_date: e.target.value })}
              />
            </div>
            <button
              onClick={onAdd}
              disabled={saving}
              className="flex items-center justify-center gap-1 rounded-md bg-brand py-2 text-[15px] font-medium text-brand-foreground transition enabled:hover:opacity-90 disabled:opacity-40 md:col-span-1 md:py-0"
            >
              <Plus className="h-4 w-4" /> {saving ? "Adding…" : "Add"}
            </button>
          </div>
          {addError && (
            <div className="mt-3 rounded-md border border-brand/40 bg-brand/10 px-3 py-2 text-[13px] text-brand">
              Couldn&apos;t add the lead: {addError}
            </div>
          )}
        </div>

        {/* Mobile card list — under sm breakpoint */}
        <div className="block space-y-2 sm:hidden">
          {leads.length === 0 && (
            <div className="rounded-xl border border-border bg-card px-3 py-8 text-center text-[15px] text-muted-foreground">
              No leads yet. Add one above.
            </div>
          )}
          {leads.map((l) => (
            <div key={l.id} className="rounded-xl border border-border bg-card p-3 shadow-subtle">
              <div className="mb-2 flex items-start justify-between gap-2">
                <Link href={`/leads/${l.id}`} className="text-[16px] font-semibold hover:underline">
                  {l.full_name || <span className="italic text-muted-foreground/70">unnamed</span>}
                </Link>
                <button
                  onClick={async () => {
                    if (confirm(`Delete ${l.full_name}?`)) await deleteLead(l.id);
                  }}
                  aria-label="Delete lead"
                  className="-mr-1 -mt-1 inline-flex h-9 w-9 items-center justify-center text-muted-foreground transition hover:text-brand"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {l.profile_link && (
                <a
                  href={l.profile_link}
                  target="_blank"
                  rel="noreferrer"
                  className="mb-2 inline-flex max-w-full items-center gap-1 truncate text-[13px] text-muted-foreground hover:underline"
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  <span className="truncate">{l.profile_link.replace(/^https?:\/\/(www\.)?/, "")}</span>
                </a>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <LeadTypeSelect
                  chipTrigger
                  value={l.lead_type}
                  onChange={(v) => onPatch(l.id, { lead_type: v })}
                />
                <select
                  value={l.stage}
                  onChange={(e) => onPatch(l.id, { stage: e.target.value as Stage })}
                  className="rounded-md !px-2 !py-1 !text-[14px] font-medium"
                >
                  {Object.entries(STAGE_META)
                    .sort(([, a], [, b]) => a.order - b.order)
                    .map(([s, m]) => (
                      <option key={s} value={s}>
                        {m.label}
                      </option>
                    ))}
                </select>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1 block text-[12px] uppercase tracking-[0.1em] text-muted-foreground">
                    First contact
                  </span>
                  <input
                    type="date"
                    value={l.first_contact_date ?? ""}
                    onChange={(e) => onPatch(l.id, { first_contact_date: e.target.value || null })}
                    className="w-full"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] uppercase tracking-[0.1em] text-muted-foreground">
                    Call booked
                  </span>
                  <input
                    type="date"
                    value={l.call_booked_date ?? ""}
                    onChange={(e) => {
                      const v = e.target.value || null;
                      const patch: Partial<Lead> = { call_booked_date: v };
                      if (v && (l.stage === "outbound" || l.stage === "inbound" || l.stage === "follow_up" || l.stage === "call_proposed")) {
                        patch.stage = "call_booked";
                      }
                      onPatch(l.id, patch);
                    }}
                    className="w-full"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>

        {/* Table — sm+ only */}
        <div className="hidden overflow-x-auto rounded-xl border border-border bg-card shadow-subtle sm:block">
          <table className="w-full text-[15px]">
            <thead className="bg-surface-2 text-left text-[12px] uppercase tracking-[0.12em] text-muted-foreground">
              <tr>
                <th className="px-3 py-3 font-medium">Full Name</th>
                <th className="px-3 py-3 font-medium">Profile Link</th>
                <th className="px-3 py-3 font-medium">Lead Type</th>
                <th className="px-3 py-3 font-medium">Stage</th>
                <th className="px-3 py-3 font-medium">First Contact</th>
                <th className="px-3 py-3 font-medium">Booking Link Sent</th>
                <th className="px-3 py-3 font-medium">Call Booked</th>
                <th className="px-3 py-3 font-medium">Follow-ups</th>
                <th className="px-3 py-3 text-center font-medium">Asset</th>
                <th className="px-3 py-3 font-medium">Subniche</th>
                <th className="px-3 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {leads.length === 0 && (
                <tr>
                  <td colSpan={11} className="px-3 py-12 text-center text-muted-foreground">
                    No leads yet. Add one above.
                  </td>
                </tr>
              )}
              {leads.map((l) => (
                <tr key={l.id} className="border-t border-border transition hover:bg-surface-1">
                  <td className="px-3 py-2">
                    <Link href={`/leads/${l.id}`} className="font-medium hover:underline">
                      {l.full_name || <span className="italic text-muted-foreground/70">unnamed</span>}
                    </Link>
                  </td>
                  <td className="max-w-[220px] truncate px-3 py-2 text-muted-foreground">
                    {l.profile_link ? (
                      <a className="inline-flex items-center gap-1 hover:underline" href={l.profile_link} target="_blank" rel="noreferrer">
                        <span className="truncate">{l.profile_link.replace(/^https?:\/\/(www\.)?/, "")}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <LeadTypeSelect
                      chipTrigger
                      value={l.lead_type}
                      onChange={(v) => onPatch(l.id, { lead_type: v })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={l.stage}
                      onChange={(e) => onPatch(l.id, { stage: e.target.value as Stage })}
                      className="!text-[13px]"
                    >
                      {Object.entries(STAGE_META)
                        .sort(([, a], [, b]) => a.order - b.order)
                        .map(([s, m]) => (
                          <option key={s} value={s}>
                            {m.label}
                          </option>
                        ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="date"
                      value={l.first_contact_date ?? ""}
                      onChange={(e) => onPatch(l.id, { first_contact_date: e.target.value || null })}
                      className="!text-[13px]"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="date"
                      value={l.booking_link_sent_date ?? ""}
                      onChange={(e) => onPatch(l.id, { booking_link_sent_date: e.target.value || null })}
                      className="!text-[13px]"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="date"
                      value={l.call_booked_date ?? ""}
                      onChange={(e) => {
                        const v = e.target.value || null;
                        const patch: Partial<Lead> = { call_booked_date: v };
                        if (v && (l.stage === "outbound" || l.stage === "inbound" || l.stage === "follow_up" || l.stage === "call_proposed")) {
                          patch.stage = "call_booked";
                        }
                        onPatch(l.id, patch);
                      }}
                      className="!text-[13px]"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      value={l.follow_ups}
                      onChange={(e) => onPatch(l.id, { follow_ups: Number(e.target.value) || 0 })}
                      className="w-16 !text-[13px] font-mono tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={l.asset_consumed}
                      onChange={(e) => onPatch(l.id, { asset_consumed: e.target.checked })}
                      className="accent-brand"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      value={l.subniche ?? ""}
                      onChange={(e) => onPatch(l.id, { subniche: e.target.value || null })}
                      className="!text-[13px]"
                      placeholder="—"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      onClick={async () => {
                        if (confirm(`Delete ${l.full_name}?`)) await deleteLead(l.id);
                      }}
                      className="text-muted-foreground transition hover:text-brand"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="text-[13px] text-muted-foreground/70">
          {leads.length} {leads.length === 1 ? "lead" : "leads"} • Edits save instantly • Pipeline & Dashboard auto-update
        </div>
      </main>
    </>
  );
}
