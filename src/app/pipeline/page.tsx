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
import { useLeads, moveStage } from "@/lib/leads-store";
import { STAGE_META, STAGE_TONES, pipelineColumns, type Stage } from "@/lib/types";
import type { Lead } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { ExternalLink, Phone, Sparkles } from "lucide-react";
import { DIAL_STAGE_META, LEAD_TYPE_META } from "@/lib/types";
import { BRANDING } from "@/config/branding";

export default function PipelinePage() {
  const { leads: allLeads } = useLeads();
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  // DM Setting board shows DM-sourced leads only — dial-sourced leads live on the Dialing board.
  const leads = useMemo(
    () => allLeads.filter((l) => LEAD_TYPE_META[l.lead_type].channel === "dm"),
    [allLeads],
  );

  const byStage = useMemo(() => {
    const map: Record<Stage, Lead[]> = {
      outbound: [], inbound: [], building_rapport: [], discovery: [],
      problem_awareness: [], call_proposed: [], follow_up: [],
      call_booked: [], closed: [], broke: [],
    };
    for (const l of leads) map[l.stage]?.push(l);
    return map;
  }, [leads]);

  const active = activeId ? leads.find((l) => l.id === activeId) ?? null : null;

  const onDragStart = (e: DragStartEvent) => setActiveId(String(e.active.id));
  const onDragEnd = async (e: DragEndEvent) => {
    setActiveId(null);
    if (!e.over) return;
    const id = String(e.active.id);
    const stage = e.over.id as Stage;
    const lead = leads.find((l) => l.id === id);
    if (!lead || lead.stage === stage) return;
    await moveStage(id, stage);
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
            DM Setting Pipeline
          </h1>
          <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-muted-foreground">
            DM-sourced leads only — dial-sourced leads go straight to the Dialing board. Drag
            cards across stages — input sheet auto-updates. Leads with a 📞 badge are also in the
            dialing pipeline.
          </p>
          <div className="mt-5 flex items-center gap-1.5 text-[13px] text-muted-foreground/70">
            <Sparkles className="h-3 w-3" />
            <span>Live: {leads.length} leads across {pipelineColumns().length} stages</span>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-none px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
          {/* Columns shrink to fit and wrap to a second row — no horizontal scroll on desktop. */}
          <div className="flex flex-wrap gap-3 pb-8">
            {pipelineColumns().map((stage) => (
              <KanbanColumn key={stage} stage={stage} leads={byStage[stage] ?? []} />
            ))}
          </div>
          <DragOverlay>{active ? <LeadCard lead={active} dragging /> : null}</DragOverlay>
        </DndContext>
      </main>
    </>
  );
}

function KanbanColumn({ stage, leads }: { stage: Stage; leads: Lead[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const meta = STAGE_META[stage];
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
  const tone = STAGE_TONES[STAGE_META[lead.stage].tone];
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
      <div className="font-mono text-[12px] tabular-nums text-muted-foreground">{formatDate(lead.first_contact_date)}</div>
      {lead.dial_stage && (
        <div className="mt-1 inline-flex items-center gap-1 rounded bg-black/40 px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-white/90">
          <Phone className="h-2.5 w-2.5 shrink-0" />
          {DIAL_STAGE_META[lead.dial_stage].label}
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
