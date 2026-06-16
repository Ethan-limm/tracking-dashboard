"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import Link from "next/link";
import { useLeads, moveDialStage, sendToDialing } from "@/lib/leads-store";
import { DIAL_STAGE_META, STAGE_TONES, dialingColumns, type DialStage } from "@/lib/types";
import type { Lead } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { BRANDING } from "@/config/branding";
import { ExternalLink, Phone, Plus } from "lucide-react";

export default function DialingPage() {
  const { leads } = useLeads();
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const dialingLeads = useMemo(() => leads.filter((l) => l.dial_stage != null), [leads]);
  const notInDialing = useMemo(() => leads.filter((l) => l.dial_stage == null), [leads]);

  const byStage = useMemo(() => {
    const map = {} as Record<DialStage, Lead[]>;
    for (const s of dialingColumns()) map[s] = [];
    for (const l of dialingLeads) {
      if (l.dial_stage) map[l.dial_stage]?.push(l);
    }
    return map;
  }, [dialingLeads]);

  const active = activeId ? dialingLeads.find((l) => l.id === activeId) ?? null : null;

  const onDragStart = (e: DragStartEvent) => setActiveId(String(e.active.id));
  const onDragEnd = async (e: DragEndEvent) => {
    setActiveId(null);
    if (!e.over) return;
    const id = String(e.active.id);
    const stage = e.over.id as DialStage;
    const lead = dialingLeads.find((l) => l.id === id);
    if (!lead || lead.dial_stage === stage) return;
    await moveDialStage(id, stage);
  };

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="pointer-events-none absolute inset-0 bg-grid bg-grid bg-grid-fade opacity-30" />
        <div className="pointer-events-none absolute inset-x-0 -top-24 h-48 bg-gradient-to-b from-brand/10 via-brand/5 to-transparent" />
        <div className="relative px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            <span className="text-[13px] font-semibold uppercase tracking-[0.18em] text-amber-500/90">
              {BRANDING.name} CRM
            </span>
          </div>
          <h1 className="text-[2rem] font-semibold tracking-[-0.03em] leading-[1.05] md:text-[2.5rem]">
            Dialing Pipeline
          </h1>
          <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-muted-foreground">
            The dialing funnel. Leads land here once they submit an
            application — drag cards through the funnel to track every dial outcome.
          </p>
          <div className="mt-5 flex items-center gap-1.5 text-[13px] text-muted-foreground/70">
            <Phone className="h-3 w-3" />
            <span>
              Live: {dialingLeads.length} leads in dialing across {dialingColumns().length} stages
            </span>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-none px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <AddToDialing leads={notInDialing} />
        <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
          {/* Columns shrink to fit and wrap to a second row — no horizontal scroll on desktop. */}
          <div className="flex flex-wrap gap-3 pb-8">
            {dialingColumns().map((stage) => (
              <KanbanColumn key={stage} stage={stage} leads={byStage[stage] ?? []} />
            ))}
          </div>
          <DragOverlay>{active ? <LeadCard lead={active} dragging /> : null}</DragOverlay>
        </DndContext>
      </main>
    </>
  );
}

function AddToDialing({ leads }: { leads: Lead[] }) {
  const [picked, setPicked] = useState("");
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3 shadow-subtle">
      <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
        <Plus className="h-3.5 w-3.5" /> Add lead to dialing
      </span>
      <select
        value={picked}
        onChange={(e) => setPicked(e.target.value)}
        className="min-w-[220px] flex-1 sm:flex-none"
      >
        <option value="">Pick a lead…</option>
        {leads.map((l) => (
          <option key={l.id} value={l.id}>
            {l.full_name}
          </option>
        ))}
      </select>
      <button
        disabled={!picked}
        onClick={async () => {
          if (!picked) return;
          await sendToDialing(picked);
          setPicked("");
        }}
        className="rounded-md border border-border bg-surface-1 px-3 py-1.5 text-[14px] transition enabled:hover:bg-surface-2 disabled:opacity-40"
      >
        → Application Submitted
      </button>
      <span className="text-[13px] text-muted-foreground/70">
        {leads.length === 0 ? "All leads are already in dialing." : `${leads.length} leads not yet in dialing.`}
      </span>
    </div>
  );
}

function KanbanColumn({ stage, leads }: { stage: DialStage; leads: Lead[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const meta = DIAL_STAGE_META[stage];
  const tone = STAGE_TONES[meta.tone];
  return (
    <div id={stage} className="flex w-full flex-col sm:w-auto sm:min-w-[200px] sm:max-w-[320px] sm:flex-1">
      <div className={cn("mb-2 flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5", tone.bg)}>
        <span className={cn("text-[13px] font-semibold leading-snug tracking-[0.1em]", tone.fg)}>{meta.label}</span>
        <span className={cn("shrink-0 rounded px-1.5 py-0.5 font-mono text-[12px] tabular-nums", tone.chip, tone.fg)}>
          {leads.length}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "flex min-h-[120px] flex-col gap-2 rounded-lg border border-border/40 p-1.5 transition",
          isOver ? "border-border-strong bg-surface-2" : "bg-surface-1/30",
        )}
      >
        {leads.map((l) => (
          <DraggableCard key={l.id} lead={l} />
        ))}
        {leads.length === 0 && (
          <div className="px-2 py-3 text-[13px] text-muted-foreground/60">+ Drop here</div>
        )}
      </div>
    </div>
  );
}

function DraggableCard({ lead }: { lead: Lead }) {
  const { setNodeRef, listeners, attributes, transform, isDragging } = useDraggable({ id: lead.id });
  const style: React.CSSProperties = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : {};
  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes} className={cn(isDragging && "opacity-40")}>
      <LeadCard lead={lead} />
    </div>
  );
}

function LeadCard({ lead, dragging }: { lead: Lead; dragging?: boolean }) {
  const tone = lead.dial_stage ? STAGE_TONES[DIAL_STAGE_META[lead.dial_stage].tone] : STAGE_TONES.broke;
  return (
    <Link
      href={`/leads/${lead.id}`}
      onClick={(e) => dragging && e.preventDefault()}
      className={cn(
        "block rounded-md border border-border/60 p-2.5 text-[14px] leading-snug shadow-subtle transition hover:border-border-strong",
        dragging && "rotate-1 shadow-2xl",
        tone.bg,
      )}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <div className="font-semibold text-foreground">{lead.full_name}</div>
        {lead.deal_amount && (
          <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[12px] font-medium tabular-nums text-white">
            {formatCurrency(lead.deal_amount)}
          </span>
        )}
      </div>
      <div className="font-mono text-[12px] tabular-nums text-muted-foreground">
        App: {formatDate(lead.dial_entered_date)}
      </div>
      {lead.confirmed_show && (
        <div className="mt-1 inline-flex items-center gap-1 rounded bg-black/40 px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-white/90">
          ✓ Confirmed show
        </div>
      )}
      {lead.profile_link && (
        <div className="mt-1 flex items-center gap-1 truncate text-[12px] text-muted-foreground">
          <ExternalLink className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">{lead.profile_link.replace(/^https?:\/\/(www\.)?/, "")}</span>
        </div>
      )}
    </Link>
  );
}
