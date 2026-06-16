"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase, hasSupabase } from "./supabase";
import type { EodEntry } from "./types";
import { BRANDING } from "@/config/branding";

const LOCAL_KEY = `${BRANDING.storageKey}_eod_v1`;
const SEED_DEMO = process.env.NEXT_PUBLIC_SEED_DEMO_DATA === "true";

function seedEod(): EodEntry[] {
  return [];
}

function loadLocal(): EodEntry[] {
  if (typeof window === "undefined") return SEED_DEMO ? seedEod() : [];
  const raw = window.localStorage.getItem(LOCAL_KEY);
  if (!raw) {
    const initial = SEED_DEMO ? seedEod() : [];
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw) as EodEntry[];
  } catch {
    return SEED_DEMO ? seedEod() : [];
  }
}

function saveLocal(entries: EodEntry[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(entries));
  window.dispatchEvent(new Event("eod:changed"));
}

export function useEodEntries() {
  const [entries, setEntries] = useState<EodEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (hasSupabase && supabase) {
      const { data, error } = await supabase
        .from("eod_entries")
        .select("*")
        .order("date", { ascending: false });
      if (!error && data) setEntries(data as EodEntry[]);
    } else {
      setEntries(loadLocal());
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();

    if (hasSupabase && supabase) {
      const sb = supabase;
      const channel = sb
        .channel("eod-changes")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "eod_entries" },
          () => refresh(),
        )
        .subscribe();
      return () => {
        sb.removeChannel(channel);
      };
    }
    const handler = () => refresh();
    window.addEventListener("eod:changed", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("eod:changed", handler);
      window.removeEventListener("storage", handler);
    };
  }, [refresh]);

  return { entries, loading, refresh };
}

export async function addEod(entry: EodEntry) {
  if (hasSupabase && supabase) {
    const { error } = await supabase.from("eod_entries").insert(entry);
    if (error) throw error;
    return;
  }
  const all = loadLocal();
  all.unshift(entry);
  saveLocal(all);
}

export async function deleteEod(id: string) {
  if (hasSupabase && supabase) {
    const { error } = await supabase.from("eod_entries").delete().eq("id", id);
    if (error) throw error;
    return;
  }
  const all = loadLocal().filter((e) => e.id !== id);
  saveLocal(all);
}

export async function clearAllEod() {
  if (hasSupabase && supabase) {
    await supabase.from("eod_entries").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  }
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(LOCAL_KEY);
    window.dispatchEvent(new Event("eod:changed"));
  }
}

export function newEodDraft(): EodEntry {
  return {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `eod_${Math.random().toString(36).slice(2, 10)}`,
    setter_name: BRANDING.defaultSetterName,
    date: new Date().toISOString().slice(0, 10),
    outbound: 0,
    inbound: 0,
    new_leads: 0,
    calls_pitched: 0,
    calls_booked_count: 0,
    calls_booked_note: "",
    qualified_calls: "",
    dm_closes: "",
    support: "",
    day_rating: null,
    reflection: "",
    created_at: new Date().toISOString(),
  };
}
