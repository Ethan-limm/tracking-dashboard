import type { Lead } from "./types";

// Production deploys boot empty. The mk helper is kept around in case a seed is needed later.
export const MOCK_LEADS: Lead[] = [];

interface MkArgs {
  id: string;
  name: string;
  type: "inbound" | "warm_outbound";
  stage: Lead["stage"];
  date: string;
  profile?: string;
  deal?: number;
  cash?: number;
  closeType?: "one_on_one" | "group";
  bookingSent?: string;
  callBooked?: string;
}

function mk(a: MkArgs): Lead {
  const now = new Date().toISOString();
  const rich = ["building_rapport", "discovery", "problem_awareness", "call_proposed", "follow_up", "call_booked", "closed"].includes(a.stage);
  return {
    id: a.id,
    full_name: a.name,
    profile_link: a.profile ?? null,
    lead_type: a.type,
    stage: a.stage,
    first_contact_date: a.date,
    booking_link_sent_date: a.bookingSent ?? null,
    call_booked_date: a.callBooked ?? null,
    follow_ups: a.stage === "follow_up" ? 2 : a.stage === "closed" ? 3 : 0,
    asset_consumed: ["problem_awareness", "call_proposed", "call_booked", "closed"].includes(a.stage),
    subniche: null,
    last_contact: a.date,
    notes: null,
    conversation_start: a.type === "inbound" ? "inbound" : "outbound",
    lead_background_info: rich
      ? "Understand his situation, figure out his perception of the market. Probe more, be direct as well about him moving fast if he wants to really do this properly. Program + licensing etc."
      : null,
    asset_consumed_which: rich ? "Yes — consumed the IG carousel + watched the long-form video on funnel breakdown." : null,
    lead_category: rich
      ? a.deal && a.deal >= 4000
        ? "current"
        : "aspiring"
      : null,
    current_pains: rich
      ? "Slow growth on outreach, low reply rate, no real CRM, losing track of leads in DMs."
      : null,
    big_problem: rich
      ? "Doesn't have a setting system in place. Trying to scale manually without ops."
      : null,
    objections: rich ? "Pricing concern. Wants proof of ROI before committing." : null,
    deal_amount: a.deal ?? null,
    cash_collected: a.cash ?? null,
    close_type: a.closeType ?? null,
    responded: false,
    confirmed_show: false,
    dial_stage: null,
    dial_entered_date: null,
    created_at: now,
    updated_at: now,
  };
}
