import type { Lead, LeadType, Stage } from "./types";
import { LEAD_TYPE_META, DIAL_STAGES, DIAL_STAGE_META } from "./types";

export type TimePreset = "daily" | "weekly" | "biweekly" | "30d" | "custom";

export interface DateRange {
  start: Date;
  end: Date;
}

export function presetRange(preset: TimePreset, custom?: DateRange): DateRange {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const start = new Date(end);
  start.setHours(0, 0, 0, 0);
  switch (preset) {
    case "daily":
      break;
    case "weekly":
      start.setDate(start.getDate() - 6);
      break;
    case "biweekly":
      start.setDate(start.getDate() - 13);
      break;
    case "30d":
      start.setDate(start.getDate() - 29);
      break;
    case "custom":
      if (custom) return custom;
  }
  return { start, end };
}

function inRange(dateStr: string | null, r: DateRange) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  return d >= r.start && d <= r.end;
}

export interface MetricBundle {
  reached_out: number;
  responded: number;
  reply: number;
  booking_link_sent: number;
  asset_consumed: number;
  call_booked: number;
  follow_ups: number;
  unqualified: number;
  closed_won: number;
  deal: number;
  cash_collected: number;
  inbound_count: number;
  outbound_count: number;
}

/**
 * If leadType is passed, all metrics filter to that lead type.
 */
export function computeMetrics(leads: Lead[], range: DateRange, leadType?: LeadType): MetricBundle {
  const inWindow = leads.filter(
    (l) => inRange(l.first_contact_date, range) && (!leadType || l.lead_type === leadType),
  );

  const typeFiltered = leadType
    ? leads.filter((l) => l.lead_type === leadType)
    : leads;

  return {
    reached_out: inWindow.length,
    responded: inWindow.filter((l) => stageRank(l.stage) >= stageRank("building_rapport")).length,
    reply: inWindow.filter((l) => stageRank(l.stage) >= stageRank("discovery")).length,
    booking_link_sent: typeFiltered.filter((l) => inRange(l.booking_link_sent_date, range)).length,
    asset_consumed: inWindow.filter((l) => l.asset_consumed).length,
    call_booked: typeFiltered.filter((l) => inRange(l.call_booked_date, range)).length,
    follow_ups: inWindow.reduce((s, l) => s + (l.follow_ups || 0), 0),
    unqualified: inWindow.filter((l) => l.stage === "broke").length,
    closed_won: inWindow.filter((l) => l.stage === "closed").length,
    deal: inWindow.filter((l) => l.stage === "closed").reduce((s, l) => s + (l.deal_amount || 0), 0),
    cash_collected: inWindow.filter((l) => l.stage === "closed").reduce((s, l) => s + (l.cash_collected || 0), 0),
    inbound_count: inWindow.filter((l) => LEAD_TYPE_META[l.lead_type].direction === "inbound").length,
    outbound_count: inWindow.filter((l) => LEAD_TYPE_META[l.lead_type].direction === "outbound").length,
  };
}

const STAGE_RANK: Record<Stage, number> = {
  outbound: 0,
  inbound: 0,
  building_rapport: 1,
  discovery: 2,
  problem_awareness: 3,
  call_proposed: 4,
  follow_up: 5,
  call_booked: 6,
  closed: 7,
  broke: 7,
};

export function stageRank(s: Stage) {
  return STAGE_RANK[s];
}

export interface FunnelStep {
  key: Stage;
  label: string;
  count: number;
  pct_of_top: number;
  drop_off_pct: number;
}

/**
 * If leadType is passed, the funnel only counts leads matching that type.
 */
export function computeFunnel(leads: Lead[], range: DateRange, leadType?: LeadType): FunnelStep[] {
  const inWindow = leads.filter(
    (l) => inRange(l.first_contact_date, range) && (!leadType || l.lead_type === leadType),
  );
  const firstLabel =
    leadType === "warm_outbound" ? "Reached Out" : leadType === "inbound" ? "Inbound" : "Reached";
  const stages: { key: Stage; label: string; minRank: number }[] = [
    { key: "outbound", label: firstLabel, minRank: 0 },
    { key: "building_rapport", label: "Rapport", minRank: 1 },
    { key: "discovery", label: "Discovery", minRank: 2 },
    { key: "problem_awareness", label: "Problem Awareness", minRank: 3 },
    { key: "call_proposed", label: "Call Proposed", minRank: 4 },
    { key: "call_booked", label: "Call Booked", minRank: 6 },
    { key: "closed", label: "Closed", minRank: 7 },
  ];
  const counts = stages.map((s) => ({
    ...s,
    count: inWindow.filter(
      (l) => stageRank(l.stage) >= s.minRank && l.stage !== "broke",
    ).length,
  }));
  const top = counts[0]?.count || 0;
  return counts.map((c, i) => ({
    key: c.key,
    label: c.label,
    count: c.count,
    pct_of_top: top ? Math.round((c.count / top) * 100) : 0,
    drop_off_pct:
      i === 0 || !counts[i - 1].count
        ? 0
        : Math.round(((counts[i - 1].count - c.count) / counts[i - 1].count) * 100),
  }));
}

// ---------------------------------------------------------------- Dialing

// Distribution of dial leads across the dialing funnel, optionally filtered
// to one source (Self Book vs Outbound Dial). Windowed by application date.
export function computeDialFunnel(leads: Lead[], range: DateRange, leadType?: LeadType) {
  const pool = leads.filter(
    (l) =>
      l.dial_stage != null &&
      inRange(l.dial_entered_date, range) &&
      (!leadType || l.lead_type === leadType),
  );
  const total = pool.length;
  return DIAL_STAGES.map((s) => {
    const count = pool.filter((l) => l.dial_stage === s).length;
    return {
      key: s,
      label: DIAL_STAGE_META[s].label,
      tone: DIAL_STAGE_META[s].tone,
      count,
      pct_of_total: total ? Math.round((count / total) * 100) : 0,
    };
  });
}

export interface DialStats {
  self_book: number;
  outbound_dial: number;
  reached_out: number;
  responded: number;
  confirmed_shows: number;
  calls_booked: number;
  follow_ups: number;
  closed: number;
  no_close: number;
  deal: number;
  cash_collected: number;
}

// Stages that imply a call got booked at some point (booked or post-call).
const DIAL_BOOKED: ReadonlySet<string> = new Set([
  "call_booked", "closed_deal", "no_close", "no_show", "follow_up_no_close",
]);

export function computeDialStats(leads: Lead[], range: DateRange): DialStats {
  const pool = leads.filter((l) => l.dial_stage != null && inRange(l.dial_entered_date, range));
  const closed = pool.filter((l) => l.dial_stage === "closed_deal");
  return {
    self_book: pool.filter((l) => l.lead_type === "self_book_dial").length,
    outbound_dial: pool.filter((l) => l.lead_type === "outbound_dial").length,
    reached_out: pool.length,
    responded: pool.filter((l) => l.responded).length,
    confirmed_shows: pool.filter((l) => l.confirmed_show).length,
    calls_booked: pool.filter(
      (l) => l.call_booked_date != null || DIAL_BOOKED.has(l.dial_stage as string),
    ).length,
    follow_ups: pool.filter(
      (l) => l.dial_stage === "follow_up" || l.dial_stage === "follow_up_no_close",
    ).length,
    closed: closed.length,
    no_close: pool.filter((l) => l.dial_stage === "no_close").length,
    deal: closed.reduce((s, l) => s + (l.deal_amount || 0), 0),
    cash_collected: closed.reduce((s, l) => s + (l.cash_collected || 0), 0),
  };
}

export function ratios(m: MetricBundle) {
  return {
    PRR: m.reached_out ? Math.round((m.responded / m.reached_out) * 100) : 0,
    QCR: m.reached_out ? Math.round((m.reply / m.reached_out) * 100) : 0,
    BRR: m.reached_out ? Math.round((m.booking_link_sent / m.reached_out) * 100) : 0,
    ABR: m.reached_out ? Math.round((m.call_booked / m.reached_out) * 100) : 0,
  };
}
