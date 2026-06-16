export const STAGES = [
  "outbound",
  "inbound",
  "building_rapport",
  "discovery",
  "problem_awareness",
  "call_proposed",
  "follow_up",
  "call_booked",
  "closed",
  "broke",
] as const;

export type Stage = (typeof STAGES)[number];

// Dialing pipeline — dialers move leads through this funnel after they
// submit an application. A lead with dial_stage = null is not in dialing yet.
export const DIAL_STAGES = [
  "application_submitted",
  "call_booked",
  "no_answer_1",
  "texted_with_response",
  "follow_up",
  "triage_delete_book",
  "closed_deal",
  "no_close",
  "no_show",
  "follow_up_no_close",
] as const;

export type DialStage = (typeof DIAL_STAGES)[number];

export type LeadType = "inbound" | "warm_outbound" | "self_book_dial" | "outbound_dial";

// Labels + which direction each source counts toward, and which funnel
// (channel) the lead belongs to: DM leads live on the DM Setting board,
// dial leads go straight into the Dialing pipeline.
// `warm_outbound` keeps its stored value for backward compatibility; only the label changed.
export const LEAD_TYPE_META: Record<
  LeadType,
  { label: string; direction: "inbound" | "outbound"; channel: "dm" | "dial" }
> = {
  inbound: { label: "Inbound (DM's)", direction: "inbound", channel: "dm" },
  warm_outbound: { label: "Outbound (DM's)", direction: "outbound", channel: "dm" },
  self_book_dial: { label: "Self Book (Dial)", direction: "inbound", channel: "dial" },
  outbound_dial: { label: "Outbound (Dial)", direction: "outbound", channel: "dial" },
};
export type CloseType = "one_on_one" | "group";
export type ConversationStart = "inbound" | "outbound";
export type LeadCategory = "aspiring" | "current";

export interface Lead {
  id: string;
  full_name: string;
  profile_link: string | null;
  lead_type: LeadType;
  stage: Stage;
  first_contact_date: string | null;
  booking_link_sent_date: string | null;
  call_booked_date: string | null;
  follow_ups: number;
  asset_consumed: boolean;
  subniche: string | null;
  last_contact: string | null;
  notes: string | null;
  conversation_start: ConversationStart | null;
  lead_background_info: string | null;
  asset_consumed_which: string | null;
  lead_category: LeadCategory | null;
  current_pains: string | null;
  big_problem: string | null;
  objections: string | null;
  deal_amount: number | null;
  cash_collected: number | null;
  close_type: CloseType | null;
  // Dial leads: the lead picked up / engaged on the dial (drives "Responded").
  responded: boolean;
  // Dial leads: the lead confirmed they'll show up to the booked call.
  confirmed_show: boolean;
  // Dialing pipeline (null = not sent to dialing). Independent of `stage` so
  // the DM-setting history is preserved when a lead enters the dialing funnel.
  dial_stage: DialStage | null;
  dial_entered_date: string | null;
  created_at: string;
  updated_at: string;
}

export const STAGE_META: Record<
  Stage,
  { label: string; tone: keyof typeof STAGE_TONES; order: number }
> = {
  outbound: { label: "WARM OUTBOUND", tone: "outbound", order: 0 },
  inbound: { label: "INBOUND", tone: "inbound", order: 0 },
  building_rapport: { label: "BUILDING RAPPORT", tone: "rapport", order: 1 },
  discovery: { label: "DISCOVERY / PROBING", tone: "discovery", order: 2 },
  problem_awareness: { label: "PROBLEM AWARENESS", tone: "problem", order: 3 },
  call_proposed: { label: "CALL PROPOSED", tone: "proposed", order: 4 },
  follow_up: { label: "FOLLOW UP", tone: "follow", order: 5 },
  call_booked: { label: "CALL BOOKED 🚀", tone: "booked", order: 6 },
  closed: { label: "CLOSED", tone: "closed", order: 7 },
  broke: { label: "BROKE", tone: "broke", order: 8 },
};

export const DIAL_STAGE_META: Record<
  DialStage,
  { label: string; tone: keyof typeof STAGE_TONES; order: number }
> = {
  application_submitted: { label: "APPLICATION SUBMITTED", tone: "inbound", order: 0 },
  call_booked: { label: "CALL BOOKED 🚀", tone: "booked", order: 1 },
  no_answer_1: { label: "NO ANSWER 1", tone: "proposed", order: 2 },
  texted_with_response: { label: "TEXTED WITH RESPONSE", tone: "discovery", order: 3 },
  follow_up: { label: "FOLLOW-UP", tone: "follow", order: 4 },
  triage_delete_book: { label: "CALL BOOKED TRIAGED", tone: "problem", order: 5 },
  closed_deal: { label: "CLOSED DEAL", tone: "closed", order: 6 },
  no_close: { label: "NO-CLOSE", tone: "outbound", order: 7 },
  no_show: { label: "NO-SHOW", tone: "broke", order: 8 },
  follow_up_no_close: { label: "FOLLOW-UP NO-CLOSE / LAST NO-SHOW", tone: "rapport", order: 9 },
};

export const STAGE_TONES = {
  outbound: { bg: "bg-stage-outbound-bg", fg: "text-stage-outbound-fg", chip: "bg-stage-outbound-chip" },
  inbound: { bg: "bg-stage-inbound-bg", fg: "text-stage-inbound-fg", chip: "bg-stage-inbound-chip" },
  rapport: { bg: "bg-stage-rapport-bg", fg: "text-stage-rapport-fg", chip: "bg-stage-rapport-chip" },
  discovery: { bg: "bg-stage-discovery-bg", fg: "text-stage-discovery-fg", chip: "bg-stage-discovery-chip" },
  problem: { bg: "bg-stage-problem-bg", fg: "text-stage-problem-fg", chip: "bg-stage-problem-chip" },
  proposed: { bg: "bg-stage-proposed-bg", fg: "text-stage-proposed-fg", chip: "bg-stage-proposed-chip" },
  follow: { bg: "bg-stage-follow-bg", fg: "text-stage-follow-fg", chip: "bg-stage-follow-chip" },
  booked: { bg: "bg-stage-booked-bg", fg: "text-stage-booked-fg", chip: "bg-stage-booked-chip" },
  closed: { bg: "bg-stage-closed-bg", fg: "text-stage-closed-fg", chip: "bg-stage-closed-chip" },
  broke: { bg: "bg-stage-broke-bg", fg: "text-stage-broke-fg", chip: "bg-stage-broke-chip" },
} as const;

export interface EodEntry {
  id: string;
  setter_name: string;
  date: string; // YYYY-MM-DD
  outbound: number;
  inbound: number;
  new_leads: number;
  calls_pitched: number;
  calls_booked_count: number;
  calls_booked_note: string;
  qualified_calls: string;
  dm_closes: string;
  support: string;
  day_rating: number | null; // 1-5
  reflection: string;
  created_at: string;
}

export function pipelineColumns(): Stage[] {
  // Outbound + Inbound share the same first column visually but stored separately
  return [
    "outbound",
    "inbound",
    "building_rapport",
    "discovery",
    "problem_awareness",
    "call_proposed",
    "follow_up",
    "call_booked",
    "closed",
    "broke",
  ];
}

export function dialingColumns(): DialStage[] {
  return [...DIAL_STAGES];
}
