"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase, hasSupabase } from "./supabase";
import type { Lead, Stage, DialStage } from "./types";
import { MOCK_LEADS } from "./mock-data";
import { BRANDING } from "@/config/branding";

const LOCAL_KEY = `${BRANDING.storageKey}_leads_v1`;
// Default is no seed. Set NEXT_PUBLIC_SEED_DEMO_DATA=true to opt in.
const SEED_DEMO = process.env.NEXT_PUBLIC_SEED_DEMO_DATA === "true";

function loadLocal(): Lead[] {
  if (typeof window === "undefined") return SEED_DEMO ? MOCK_LEADS : [];
  const raw = window.localStorage.getItem(LOCAL_KEY);
  if (!raw) {
    const initial = SEED_DEMO ? MOCK_LEADS : [];
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    // Leads saved before the dialing pipeline existed lack the dial fields.
    return (JSON.parse(raw) as Lead[]).map((l) => ({
      ...l,
      responded: l.responded ?? false,
      confirmed_show: l.confirmed_show ?? false,
      dial_stage: l.dial_stage ?? null,
      dial_entered_date: l.dial_entered_date ?? null,
    }));
  } catch {
    return SEED_DEMO ? MOCK_LEADS : [];
  }
}

function saveLocal(leads: Lead[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(leads));
  window.dispatchEvent(new Event("leads:changed"));
}

export function useLeads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (hasSupabase && supabase) {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) setLeads(data as Lead[]);
    } else {
      setLeads(loadLocal());
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();

    if (hasSupabase && supabase) {
      const sb = supabase;
      const channel = sb
        .channel("leads-changes")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "leads" },
          () => refresh(),
        )
        .subscribe();
      return () => {
        sb.removeChannel(channel);
      };
    }

    const handler = () => refresh();
    window.addEventListener("leads:changed", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("leads:changed", handler);
      window.removeEventListener("storage", handler);
    };
  }, [refresh]);

  return { leads, loading, refresh };
}

export async function upsertLead(lead: Lead) {
  if (hasSupabase && supabase) {
    const { error } = await supabase.from("leads").upsert(lead);
    if (error) throw error;
    return;
  }
  const all = loadLocal();
  const idx = all.findIndex((l) => l.id === lead.id);
  if (idx >= 0) all[idx] = { ...lead, updated_at: new Date().toISOString() };
  else all.unshift(lead);
  saveLocal(all);
}

export async function updateLead(id: string, patch: Partial<Lead>) {
  if (hasSupabase && supabase) {
    const { error } = await supabase
      .from("leads")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
    return;
  }
  const all = loadLocal();
  const idx = all.findIndex((l) => l.id === id);
  if (idx >= 0) {
    all[idx] = { ...all[idx], ...patch, updated_at: new Date().toISOString() };
    saveLocal(all);
  }
}

export async function deleteLead(id: string) {
  if (hasSupabase && supabase) {
    const { error } = await supabase.from("leads").delete().eq("id", id);
    if (error) throw error;
    return;
  }
  const all = loadLocal().filter((l) => l.id !== id);
  saveLocal(all);
}

export async function moveStage(id: string, stage: Stage) {
  const patch: Partial<Lead> = { stage };
  // Auto-fill key dates when crossing a stage boundary
  const today = new Date().toISOString().slice(0, 10);
  if (stage === "call_booked") patch.call_booked_date = today;
  await updateLead(id, patch);
}

export async function moveDialStage(id: string, dial_stage: DialStage) {
  const patch: Partial<Lead> = { dial_stage };
  // Stamp the booking date when a dial lead reaches Call Booked.
  if (dial_stage === "call_booked") patch.call_booked_date = new Date().toISOString().slice(0, 10);
  await updateLead(id, patch);
}

// Drops a lead into the dialing pipeline at "Application Submitted".
export async function sendToDialing(id: string) {
  await updateLead(id, {
    dial_stage: "application_submitted",
    dial_entered_date: new Date().toISOString().slice(0, 10),
  });
}

export async function removeFromDialing(id: string) {
  await updateLead(id, { dial_stage: null });
}

export function newLeadDefaults(): Lead {
  return {
    id: cryptoRandomId(),
    full_name: "",
    profile_link: null,
    lead_type: "warm_outbound",
    stage: "outbound",
    first_contact_date: new Date().toISOString().slice(0, 10),
    booking_link_sent_date: null,
    call_booked_date: null,
    follow_ups: 0,
    asset_consumed: false,
    subniche: null,
    last_contact: null,
    notes: null,
    conversation_start: null,
    lead_background_info: null,
    asset_consumed_which: null,
    lead_category: null,
    current_pains: null,
    big_problem: null,
    objections: null,
    deal_amount: null,
    cash_collected: null,
    close_type: null,
    responded: false,
    confirmed_show: false,
    dial_stage: null,
    dial_entered_date: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

function cryptoRandomId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `ld_${Math.random().toString(36).slice(2, 10)}`;
}

export async function clearAllData() {
  if (hasSupabase && supabase) {
    await supabase.from("leads").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  }
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(LOCAL_KEY);
    window.dispatchEvent(new Event("leads:changed"));
  }
}
