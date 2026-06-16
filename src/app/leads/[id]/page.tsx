"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLeads, updateLead, deleteLead, sendToDialing, removeFromDialing } from "@/lib/leads-store";
import type { Lead, Stage, DialStage, CloseType, ConversationStart, LeadCategory } from "@/lib/types";
import { STAGE_META, STAGE_TONES, DIAL_STAGE_META, LEAD_TYPE_META } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { ArrowLeft, ExternalLink, Image as ImageIcon, Phone, Trash2 } from "lucide-react";
import { BRANDING } from "@/config/branding";

export default function LeadPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { leads } = useLeads();
  const lead = leads.find((l) => l.id === id);
  const [pictures, setPictures] = useState<string[]>([]);

  // Lead-detail Notes replaced by structured fields.
  const [leadBg, setLeadBg] = useState("");
  const [assetWhich, setAssetWhich] = useState("");
  const [pains, setPains] = useState("");
  const [bigProblem, setBigProblem] = useState("");
  const [objections, setObjections] = useState("");

  useEffect(() => {
    if (!lead) return;
    setLeadBg(lead.lead_background_info ?? "");
    setAssetWhich(lead.asset_consumed_which ?? "");
    setPains(lead.current_pains ?? "");
    setBigProblem(lead.big_problem ?? "");
    setObjections(lead.objections ?? "");
  }, [lead?.id]);

  useEffect(() => {
    if (!id || typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(`lead_pics_${id}`);
      setPictures(raw ? JSON.parse(raw) : []);
    } catch {
      setPictures([]);
    }
  }, [id]);

  if (!lead) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8 text-center text-muted-foreground">
        Lead not found.{" "}
        <Link href="/pipeline" className="underline">
          Back to pipeline
        </Link>
      </div>
    );
  }

  const tone = STAGE_TONES[STAGE_META[lead.stage].tone];
  const canShowPictures =
    lead.stage === "call_booked" || lead.stage === "closed" || lead.stage === "broke";

  const onPickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !files.length) return;
    const reader = new FileReader();
    reader.onload = () => {
      const next = [...pictures, reader.result as string];
      setPictures(next);
      window.localStorage.setItem(`lead_pics_${lead.id}`, JSON.stringify(next));
    };
    reader.readAsDataURL(files[0]);
  };

  return (
    <main className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <Link
        href="/pipeline"
        className="inline-flex items-center gap-1.5 text-[14px] text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to pipeline
      </Link>

      <div className={cn("rounded-xl border border-border p-4 shadow-subtle sm:p-6", tone.bg)}>
        <div className="mb-2 flex items-center gap-2 text-[12px]">
          <span className={cn("rounded px-2 py-0.5 font-semibold tracking-[0.1em]", tone.chip, tone.fg)}>
            {STAGE_META[lead.stage].label}
          </span>
          <span
            className={cn(
              "rounded px-2 py-0.5 font-medium",
              LEAD_TYPE_META[lead.lead_type].direction === "inbound"
                ? "bg-stage-inbound-chip text-stage-inbound-fg"
                : "bg-stage-outbound-chip text-stage-outbound-fg",
            )}
          >
            {LEAD_TYPE_META[lead.lead_type].label.toUpperCase()}
          </span>
          {lead.dial_stage && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold tracking-[0.1em]",
                STAGE_TONES[DIAL_STAGE_META[lead.dial_stage].tone].chip,
                STAGE_TONES[DIAL_STAGE_META[lead.dial_stage].tone].fg,
              )}
            >
              <Phone className="h-2.5 w-2.5" /> DIALING: {DIAL_STAGE_META[lead.dial_stage].label}
            </span>
          )}
        </div>
        <h1 className="break-words text-[1.6rem] font-semibold tracking-[-0.02em] leading-[1.05] sm:text-[2rem]">{lead.full_name}</h1>
        {lead.profile_link && (
          <a
            href={lead.profile_link}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-[15px] text-muted-foreground transition hover:underline"
          >
            <ExternalLink className="h-3 w-3" />
            {lead.profile_link.replace(/^https?:\/\/(www\.)?/, "")}
          </a>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-border bg-card p-5 shadow-subtle">
            <div className="mb-5 flex items-center gap-2">
              <span className="section-eyebrow">Lead detail</span>
              <div className="h-px flex-1 bg-border" />
              <span className="text-[12px] uppercase tracking-[0.1em] text-muted-foreground/60">
                Auto-saves
              </span>
            </div>

            <div className="space-y-5">
              {/* Field 1 — dropdown */}
              <FieldGroup label="How did conversation start?" hint="Dropdown">
                <select
                  value={lead.conversation_start ?? ""}
                  onChange={(e) =>
                    updateLead(lead.id, {
                      conversation_start: (e.target.value || null) as ConversationStart | null,
                    })
                  }
                  className="w-full max-w-xs"
                >
                  <option value="">—</option>
                  <option value="inbound">Inbound</option>
                  <option value="outbound">Outbound</option>
                </select>
              </FieldGroup>

              {/* Field 2 — text */}
              <FieldGroup label="Lead background info">
                <textarea
                  rows={4}
                  value={leadBg}
                  onChange={(e) => setLeadBg(e.target.value)}
                  onBlur={() => updateLead(lead.id, { lead_background_info: leadBg || null })}
                  placeholder="What do you first notice about them? Background, niche, voice, audience, current setup..."
                  className="w-full"
                />
              </FieldGroup>

              {/* Field 3 — text */}
              <FieldGroup label="Did they consume an asset? Which?">
                <textarea
                  rows={2}
                  value={assetWhich}
                  onChange={(e) => setAssetWhich(e.target.value)}
                  onBlur={() => updateLead(lead.id, { asset_consumed_which: assetWhich || null })}
                  placeholder="Yes / No — and which one (carousel, long-form video, free guide, etc.)"
                  className="w-full"
                />
              </FieldGroup>

              {/* Field 4 — dropdown */}
              <FieldGroup label="Type of lead" hint="Dropdown">
                <select
                  value={lead.lead_category ?? ""}
                  onChange={(e) =>
                    updateLead(lead.id, {
                      lead_category: (e.target.value || null) as LeadCategory | null,
                    })
                  }
                  className="w-full max-w-xs"
                >
                  <option value="">—</option>
                  {BRANDING.leadCategoryOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </FieldGroup>

              {/* Field 5 — text */}
              <FieldGroup label="Current pains">
                <textarea
                  rows={3}
                  value={pains}
                  onChange={(e) => setPains(e.target.value)}
                  onBlur={() => updateLead(lead.id, { current_pains: pains || null })}
                  placeholder="List the specific pain points they're feeling right now..."
                  className="w-full"
                />
              </FieldGroup>

              {/* Field 6 — text */}
              <FieldGroup label="Big problem">
                <textarea
                  rows={2}
                  value={bigProblem}
                  onChange={(e) => setBigProblem(e.target.value)}
                  onBlur={() => updateLead(lead.id, { big_problem: bigProblem || null })}
                  placeholder="The one thing that, if solved, would change everything for them..."
                  className="w-full"
                />
              </FieldGroup>

              {/* Field 7 — text */}
              <FieldGroup label="Objections">
                <textarea
                  rows={3}
                  value={objections}
                  onChange={(e) => setObjections(e.target.value)}
                  onBlur={() => updateLead(lead.id, { objections: objections || null })}
                  placeholder="What's holding them back? Price, timing, doubt, prior bad experience..."
                  className="w-full"
                />
              </FieldGroup>
            </div>
          </section>

          {canShowPictures && (
            <section className="rounded-xl border border-border bg-card p-5 shadow-subtle">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="section-eyebrow">Pictures (post-booking)</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
                <label className="ml-3 inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-1 px-3 py-1.5 text-[14px] transition hover:bg-surface-2">
                  <ImageIcon className="h-3 w-3" /> Upload
                  <input type="file" accept="image/*" className="hidden" onChange={onPickImage} />
                </label>
              </div>
              {pictures.length === 0 ? (
                <div className="text-[14px] text-muted-foreground/70">No pictures yet.</div>
              ) : (
                <div className="grid grid-cols-3 gap-2 md:grid-cols-4">
                  {pictures.map((src, i) => (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      key={i}
                      src={src}
                      alt={`Lead pic ${i + 1}`}
                      className="aspect-square w-full rounded border border-border object-cover"
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-card p-5 shadow-subtle">
            <div className="mb-3 flex items-center gap-2">
              <span className="section-eyebrow">Stage</span>
              <div className="h-px flex-1 bg-border" />
            </div>
            <select
              value={lead.stage}
              onChange={(e) => updateLead(lead.id, { stage: e.target.value as Stage })}
              className="w-full"
            >
              {Object.entries(STAGE_META)
                .sort(([, a], [, b]) => a.order - b.order)
                .map(([s, m]) => (
                  <option key={s} value={s}>
                    {m.label}
                  </option>
                ))}
            </select>
          </section>

          <section className="rounded-xl border border-border bg-card p-5 shadow-subtle">
            <div className="mb-3 flex items-center gap-2">
              <span className="section-eyebrow">Dialing pipeline</span>
              <div className="h-px flex-1 bg-border" />
              <Phone className="h-3 w-3 text-muted-foreground/60" />
            </div>
            {lead.dial_stage ? (
              <div className="space-y-3">
                <select
                  value={lead.dial_stage}
                  onChange={(e) => updateLead(lead.id, { dial_stage: e.target.value as DialStage })}
                  className="w-full"
                >
                  {Object.entries(DIAL_STAGE_META)
                    .sort(([, a], [, b]) => a.order - b.order)
                    .map(([s, m]) => (
                      <option key={s} value={s}>
                        {m.label}
                      </option>
                    ))}
                </select>
                <DataRow label="Application date" value={formatDate(lead.dial_entered_date)} />
                <label className="flex cursor-pointer items-center justify-between border-b border-border/60 py-2 text-[14px]">
                  <span className="text-muted-foreground">Answered the dial</span>
                  <input
                    type="checkbox"
                    checked={lead.responded}
                    onChange={(e) => updateLead(lead.id, { responded: e.target.checked })}
                    className="h-4 w-4 accent-brand"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between border-b border-border/60 py-2 text-[14px]">
                  <span className="text-muted-foreground">Confirmed show</span>
                  <input
                    type="checkbox"
                    checked={lead.confirmed_show}
                    onChange={(e) => updateLead(lead.id, { confirmed_show: e.target.checked })}
                    className="h-4 w-4 accent-brand"
                  />
                </label>
                <button
                  onClick={() => removeFromDialing(lead.id)}
                  className="w-full rounded-md border border-border bg-surface-1 py-2 text-[14px] text-muted-foreground transition hover:bg-surface-2 hover:text-foreground"
                >
                  Remove from dialing
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[14px] text-muted-foreground">
                  Not in the dialing funnel yet. Send the lead here once they submit an application.
                </p>
                <button
                  onClick={() => sendToDialing(lead.id)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-surface-1 py-2 text-[14px] transition hover:bg-surface-2"
                >
                  <Phone className="h-3.5 w-3.5" /> Send to Dialing → Application Submitted
                </button>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-card p-5 shadow-subtle">
            <div className="mb-3 flex items-center gap-2">
              <span className="section-eyebrow">Dates</span>
              <div className="h-px flex-1 bg-border" />
            </div>
            <DataRow label="First contact" value={formatDate(lead.first_contact_date)} />
            <DataRow label="Booking link sent" value={formatDate(lead.booking_link_sent_date)} />
            <DataRow label="Call booked" value={formatDate(lead.call_booked_date)} />
            <DataRow label="Last contact" value={formatDate(lead.last_contact)} />
            <DataRow label="Follow-ups" value={String(lead.follow_ups)} />
            <DataRow label="Asset consumed" value={lead.asset_consumed ? "Yes" : "No"} />
          </section>

          {(lead.stage === "closed" ||
            lead.stage === "broke" ||
            lead.dial_stage === "closed_deal" ||
            lead.dial_stage === "no_close") && (
            <section className="rounded-xl border border-border bg-card p-5 shadow-subtle">
              <div className="mb-3 flex items-center gap-2">
                <span className="section-eyebrow">Deal</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-[13px] uppercase tracking-[0.1em] text-muted-foreground">Deal amount</label>
                  <input
                    type="number"
                    value={lead.deal_amount ?? ""}
                    onChange={(e) =>
                      updateLead(lead.id, {
                        deal_amount: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] uppercase tracking-[0.1em] text-muted-foreground">Cash collected</label>
                  <input
                    type="number"
                    value={lead.cash_collected ?? ""}
                    onChange={(e) =>
                      updateLead(lead.id, {
                        cash_collected: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] uppercase tracking-[0.1em] text-muted-foreground">Close type</label>
                  <select
                    value={lead.close_type ?? ""}
                    onChange={(e) =>
                      updateLead(lead.id, {
                        close_type: (e.target.value || null) as CloseType | null,
                      })
                    }
                    className="w-full"
                  >
                    <option value="">—</option>
                    <option value="one_on_one">1-on-1</option>
                    <option value="group">Group student</option>
                  </select>
                </div>
                <div className="pt-2 text-[14px] text-muted-foreground">
                  Deal total: <span className="text-foreground">{formatCurrency(lead.deal_amount)}</span>
                </div>
              </div>
            </section>
          )}

          <button
            onClick={async () => {
              if (confirm(`Delete ${lead.full_name}?`)) {
                await deleteLead(lead.id);
                router.push("/pipeline");
              }
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-surface-1 py-2.5 text-[14px] text-brand transition hover:bg-brand/10"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete lead
          </button>
        </div>
      </div>
    </main>
  );
}

function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 py-2 text-[14px] last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono tabular-nums">{value}</span>
    </div>
  );
}

function FieldGroup({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <label className="text-[14px] font-semibold tracking-tight text-foreground">{label}</label>
        {hint && (
          <span className="text-[12px] uppercase tracking-[0.1em] text-muted-foreground/60">
            {hint}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
