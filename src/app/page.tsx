"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLeads } from "@/lib/leads-store";
import { useEodEntries } from "@/lib/eod-store";
import {
  computeMetrics,
  computeFunnel,
  computeDialFunnel,
  computeDialStats,
  presetRange,
  type TimePreset,
} from "@/lib/metrics";
import { STAGE_TONES } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Sparkles, Inbox, Send, TrendingUp, ArrowRight, Phone, MessageCircle } from "lucide-react";
import { BRANDING } from "@/config/branding";

const PRESETS: { key: TimePreset; label: string }[] = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "biweekly", label: "Bi-weekly" },
  { key: "30d", label: "30 Days" },
  { key: "custom", label: "Custom" },
];

type CashFilter = "all" | "one_on_one" | "group";
type Board = "dm" | "dial";

export default function DashboardPage() {
  const { leads } = useLeads();
  const { entries: eodEntries } = useEodEntries();
  const [board, setBoard] = useState<Board>("dm");
  const [preset, setPreset] = useState<TimePreset>("weekly");
  const [customStart, setCustomStart] = useState<string>("");
  const [customEnd, setCustomEnd] = useState<string>("");
  const [cashFilter, setCashFilter] = useState<CashFilter>("all");

  const range = useMemo(() => {
    if (preset === "custom" && customStart && customEnd) {
      return presetRange("custom", {
        start: new Date(customStart),
        end: new Date(customEnd + "T23:59:59"),
      });
    }
    return presetRange(preset === "custom" ? "30d" : preset);
  }, [preset, customStart, customEnd]);

  const metrics = useMemo(() => computeMetrics(leads, range), [leads, range]);
  // Two funnels — outbound above inbound.
  const funnelOutbound = useMemo(() => computeFunnel(leads, range, "warm_outbound"), [leads, range]);
  const funnelInbound = useMemo(() => computeFunnel(leads, range, "inbound"), [leads, range]);

  // Dialing dashboard data — Self Book vs Outbound Dial.
  const dialStats = useMemo(() => computeDialStats(leads, range), [leads, range]);
  const dialFunnelSelfBook = useMemo(() => computeDialFunnel(leads, range, "self_book_dial"), [leads, range]);
  const dialFunnelOutbound = useMemo(() => computeDialFunnel(leads, range, "outbound_dial"), [leads, range]);

  const cashFiltered = useMemo(
    () =>
      leads.filter((l) => {
        if (l.stage !== "closed") return false;
        if (cashFilter === "all") return true;
        return l.close_type === cashFilter;
      }),
    [leads, cashFilter],
  );

  const cashTotal = cashFiltered.reduce((s, l) => s + (l.cash_collected || 0), 0);
  const cashCount = cashFiltered.length;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="pointer-events-none absolute inset-0 bg-grid bg-grid bg-grid-fade opacity-30" />
        <div className="pointer-events-none absolute inset-x-0 -top-24 h-48 bg-gradient-to-b from-brand/10 via-brand/5 to-transparent" />
        <div className="relative mx-auto max-w-[1400px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            <span className="text-[13px] font-semibold uppercase tracking-[0.18em] text-amber-500/90">
              {board === "dm" ? "DM Setting Dashboard" : "Dialing Dashboard"}
            </span>
          </div>
          <h1 className="text-[2rem] font-semibold tracking-[-0.03em] leading-[1.05] md:text-[2.5rem]">
            {board === "dm" ? "How the funnel performed." : "How the dials performed."}
          </h1>
          <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-muted-foreground">
            {board === "dm"
              ? "Hard data plus the conversation funnel — so you can spot exactly where leads die and review the right convos."
              : "Self Books vs Outbound Dials — how many came in and where they sit in the dial funnel."}
          </p>
          <div className="mt-5 flex items-center gap-1.5 text-[13px] text-muted-foreground/70">
            <Sparkles className="h-3 w-3" />
            <span>{`Updates live as ${BRANDING.name} works the input sheet.`}</span>
          </div>

          {/* Board switcher — DM Setting vs Dialing */}
          <div className="mt-7 inline-flex rounded-lg border border-border bg-surface-1 p-1">
            <button
              onClick={() => setBoard("dm")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-[14px] font-medium transition",
                board === "dm" ? "bg-surface-2 text-foreground shadow-subtle" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <MessageCircle className="h-3.5 w-3.5" /> DM Setting
            </button>
            <button
              onClick={() => setBoard("dial")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-[14px] font-medium transition",
                board === "dial" ? "bg-surface-2 text-foreground shadow-subtle" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Phone className="h-3.5 w-3.5" /> Dialing
            </button>
          </div>

          {/* Time presets */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                onClick={() => setPreset(p.key)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-[14px] font-medium transition",
                  preset === p.key
                    ? "border-border-strong bg-surface-2 text-foreground"
                    : "border-border bg-surface-1 text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                )}
              >
                {p.label}
              </button>
            ))}
            {preset === "custom" && (
              <div className="ml-1 flex items-center gap-1.5">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="text-[14px]"
                />
                <span className="text-[14px] text-muted-foreground">→</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="text-[14px]"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
        {board === "dial" ? (
          <>
            {/* Self Book vs Outbound Dial */}
            <div className="grid gap-4 md:grid-cols-2">
              <SplitCard label="Self Books" subtitle="They booked the call themselves" value={dialStats.self_book} icon={<Inbox className="h-4 w-4" />} accent="info" />
              <SplitCard label="Outbound Dials" subtitle="We dialed them" value={dialStats.outbound_dial} icon={<Phone className="h-4 w-4" />} accent="brand" />
            </div>

            {/* Dial hard metrics */}
            <section className="rounded-xl border border-border bg-card p-4 shadow-subtle sm:p-6">
              <SectionHeader title="Hard metrics" hint="Counts in the selected window" />
              <div className="grid grid-cols-2 gap-x-8 gap-y-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                <Metric letter="A" label="Reached out" value={dialStats.reached_out} />
                <Metric letter="B" label="Responded" value={dialStats.responded} />
                <Metric letter="C" label="Confirmed shows" value={dialStats.confirmed_shows} />
                <Metric letter="D" label="Call booked 🚀" value={dialStats.calls_booked} highlight />
                <Metric letter="E" label="Follow-ups" value={dialStats.follow_ups} />
                <Metric letter="F" label="Closed" value={dialStats.closed} highlight />
                <Metric letter="G" label="No close" value={dialStats.no_close} />
                <Metric letter="H" label="Deal $" value={formatCurrency(dialStats.deal)} />
                <Metric letter="I" label="Cash collected" value={formatCurrency(dialStats.cash_collected)} />
              </div>
            </section>

            {/* Two dial pipelines — Self Book first, Outbound Dial second. */}
            <section className="rounded-xl border border-border bg-card p-4 shadow-subtle sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <div className="flex items-baseline gap-3">
                  <span className="section-eyebrow">Self Book pipeline</span>
                  <span className="text-[13px] text-muted-foreground/70">Where self-booked leads sit in the dial funnel</span>
                </div>
                <span className="shrink-0 rounded-full border border-info/30 bg-info/10 px-2 py-0.5 text-[12px] font-semibold uppercase tracking-wider text-info">
                  Self Book
                </span>
              </div>
              <DialFunnel funnel={dialFunnelSelfBook} />
            </section>

            <section className="rounded-xl border border-border bg-card p-4 shadow-subtle sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <div className="flex items-baseline gap-3">
                  <span className="section-eyebrow">Outbound Dial pipeline</span>
                  <span className="text-[13px] text-muted-foreground/70">Where dialed leads sit in the dial funnel</span>
                </div>
                <span className="shrink-0 rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-[12px] font-semibold uppercase tracking-wider text-brand">
                  Outbound Dial
                </span>
              </div>
              <DialFunnel funnel={dialFunnelOutbound} />
            </section>
          </>
        ) : (
        <>
        {/* Inbound vs Outbound */}
        <div className="grid gap-4 md:grid-cols-2">
          <SplitCard label="Inbound" subtitle="They reached out to us" value={metrics.inbound_count} icon={<Inbox className="h-4 w-4" />} accent="info" />
          <SplitCard label="Outbound" subtitle="We reached out to them" value={metrics.outbound_count} icon={<Send className="h-4 w-4" />} accent="brand" />
        </div>

        {/* Hard metrics */}
        <section className="rounded-xl border border-border bg-card p-4 shadow-subtle sm:p-6">
          <SectionHeader title="Hard metrics" hint="Counts in the selected window" />
          <div className="grid grid-cols-2 gap-x-8 gap-y-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            <Metric letter="A" label="Reached out" value={metrics.reached_out} />
            <Metric letter="B" label="Responded" value={metrics.responded} />
            <Metric letter="C" label="Reply" value={metrics.reply} />
            <Metric letter="D" label="Booking link sent" value={metrics.booking_link_sent} />
            <Metric letter="E" label="Asset consumed" value={metrics.asset_consumed} />
            <Metric letter="F" label="Call booked 🚀" value={metrics.call_booked} highlight />
            <Metric letter="G" label="Follow-ups" value={metrics.follow_ups} />
            <Metric letter="H" label="Unqualified" value={metrics.unqualified} />
            <Metric letter="I" label="Closed / Won" value={metrics.closed_won} />
            <Metric letter="J" label="Deal $" value={formatCurrency(metrics.deal)} />
            <Metric letter="K" label="Cash collected" value={formatCurrency(metrics.cash_collected)} />
          </div>
        </section>

        {/* Two horizontal funnels — outbound first, inbound second. */}
        <section className="rounded-xl border border-border bg-card p-4 shadow-subtle sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex items-baseline gap-3">
              <span className="section-eyebrow">Outbound conversation funnel</span>
              <span className="text-[13px] text-muted-foreground/70">
                Leads we reached out to
              </span>
            </div>
            <span className="shrink-0 rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-[12px] font-semibold uppercase tracking-wider text-brand">
              Outbound
            </span>
          </div>
          <HorizontalFunnel funnel={funnelOutbound} />
        </section>

        <section className="rounded-xl border border-border bg-card p-4 shadow-subtle sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex items-baseline gap-3">
              <span className="section-eyebrow">Inbound conversation funnel</span>
              <span className="text-[13px] text-muted-foreground/70">
                Leads that reached out to us — click a stage to find the convos to review
              </span>
            </div>
            <span className="shrink-0 rounded-full border border-info/30 bg-info/10 px-2 py-0.5 text-[12px] font-semibold uppercase tracking-wider text-info">
              Inbound
            </span>
          </div>
          <HorizontalFunnel funnel={funnelInbound} />
        </section>

        {/* Cash collected — totals at the bottom, with a 1-on-1 / Group filter. */}
        <section className="rounded-xl border border-border bg-card p-4 shadow-subtle sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <SectionHeader title="Cash collected — by close type" hint="All-time totals" noMargin />
            <div className="flex items-center gap-1.5">
              {(["all", "one_on_one", "group"] as CashFilter[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setCashFilter(f)}
                  className={cn(
                    "rounded-md border px-3 py-1.5 text-[14px] font-medium transition",
                    cashFilter === f
                      ? "border-border-strong bg-surface-2 text-foreground"
                      : "border-border bg-surface-1 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {f === "all" ? "All" : f === "one_on_one" ? "1-on-1" : "Group"}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <BigStat label="Total cash collected" value={formatCurrency(cashTotal)} icon={<TrendingUp className="h-4 w-4" />} accent />
            <BigStat label="Closes counted" value={String(cashCount)} />
            <BigStat label="Avg per close" value={formatCurrency(cashCount ? cashTotal / cashCount : 0)} />
          </div>
        </section>

        {/* Recent EOD entries */}
        <section className="rounded-xl border border-border bg-card p-4 shadow-subtle sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <SectionHeader title="Latest EOD submissions" hint={`What ${BRANDING.name} reported at end of day`} noMargin />
            <Link
              href="/eod"
              className="inline-flex items-center gap-1 text-[14px] font-medium text-muted-foreground transition hover:text-foreground"
            >
              Submit EOD <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {eodEntries.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">No EOD submissions yet.</p>
          ) : (
            <div className="space-y-3">
              {eodEntries.slice(0, 3).map((e) => (
                <div key={e.id} className="rounded-lg border border-border bg-surface-1 p-4">
                  <div className="mb-2 flex items-center justify-between text-[14px]">
                    <span className="font-medium">{e.setter_name}</span>
                    <span className="font-mono text-muted-foreground">{formatDate(e.date)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[14px] md:grid-cols-5">
                    <EodNum label="Outbound" value={e.outbound} />
                    <EodNum label="Inbound" value={e.inbound} />
                    <EodNum label="New" value={e.new_leads} />
                    <EodNum label="Pitched" value={e.calls_pitched} />
                    <EodNum label="Booked" value={e.calls_booked_count} accent />
                  </div>
                  {e.reflection && (
                    <p className="mt-3 border-t border-border pt-3 text-[14px] italic text-muted-foreground">
                      &ldquo;{e.reflection}&rdquo;
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
        </>
        )}
      </main>
    </>
  );
}

function SectionHeader({ title, hint, noMargin }: { title: string; hint?: string; noMargin?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between gap-3", !noMargin && "mb-5")}>
      <div className="flex items-baseline gap-3">
        <span className="section-eyebrow">{title}</span>
        {hint && <span className="text-[13px] text-muted-foreground/70">{hint}</span>}
      </div>
    </div>
  );
}

function Metric({ letter, label, value, highlight }: { letter: string; label: string; value: number | string; highlight?: boolean }) {
  return (
    <div>
      <div className="mb-1 flex items-center gap-1.5 text-[12px] uppercase tracking-[0.12em] text-muted-foreground">
        <span className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11px] text-muted-foreground">{letter}</span>
        <span>{label}</span>
      </div>
      <div className={cn("font-mono text-[20px] font-medium tabular-nums break-words sm:text-[24px]", highlight && "text-success")}>
        {value}
      </div>
    </div>
  );
}

function SplitCard({
  label,
  subtitle,
  value,
  icon,
  accent,
}: {
  label: string;
  subtitle: string;
  value: number;
  icon: React.ReactNode;
  accent: "info" | "brand";
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border bg-card p-6 shadow-subtle",
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute right-0 top-0 h-32 w-32 rounded-full blur-3xl",
          accent === "info" ? "bg-info/15" : "bg-brand/15",
        )}
      />
      <div
        className={cn(
          "mb-2 flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.18em]",
          accent === "info" ? "text-info" : "text-brand",
        )}
      >
        {icon}
        {label}
      </div>
      <div className="font-mono text-[48px] font-semibold leading-none tabular-nums">{value}</div>
      <div className="mt-2 text-[14px] text-muted-foreground">{subtitle}</div>
    </div>
  );
}

function BigStat({ label, value, icon, accent }: { label: string; value: string; icon?: React.ReactNode; accent?: boolean }) {
  return (
    <div className={cn("rounded-lg border bg-surface-1 p-5", accent ? "border-brand/30" : "border-border")}>
      <div className="mb-1.5 flex items-center gap-1.5 text-[13px] uppercase tracking-[0.12em] text-muted-foreground">
        {icon && <span className="opacity-70">{icon}</span>}
        {label}
      </div>
      <div className="font-mono text-[28px] font-medium tabular-nums">{value}</div>
    </div>
  );
}

function EodNum({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-[12px] uppercase tracking-[0.1em] text-muted-foreground">{label}</span>
      <span className={cn("font-mono tabular-nums", accent && "text-success font-semibold")}>{value}</span>
    </div>
  );
}

/**
 * Dial funnel — distribution of leads across the nine dialing stages,
 * color-coded to match the Dialing kanban columns.
 */
function DialFunnel({ funnel }: { funnel: ReturnType<typeof computeDialFunnel> }) {
  const total = funnel.reduce((s, f) => s + f.count, 0);
  if (total === 0) {
    return (
      <p className="py-6 text-center text-[15px] text-muted-foreground">
        No dial leads in the selected window.
      </p>
    );
  }
  const max = Math.max(...funnel.map((f) => f.count));
  return (
    <div className="-mx-2 overflow-x-auto pb-2">
      <div className="mx-2 min-w-[820px] space-y-4">
        <div className="flex h-32 items-stretch gap-1">
          {funnel.map((step) => {
            const tone = STAGE_TONES[step.tone];
            const heightPct = max ? Math.max((step.count / max) * 100, step.count ? 18 : 8) : 8;
            return (
              <Link
                key={step.key}
                href={`/dialing#${step.key}`}
                className="group relative flex flex-1 flex-col items-center justify-end"
              >
                <div
                  className={cn(
                    "relative flex w-full items-center justify-center overflow-hidden rounded-md border border-border transition group-hover:border-border-strong",
                    step.count ? tone.bg : "bg-surface-2",
                  )}
                  style={{ height: `${heightPct}%`, minHeight: 24 }}
                >
                  <span className={cn("relative font-mono text-[18px] font-semibold tabular-nums", step.count && tone.fg)}>
                    {step.count}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
        <div className="flex items-start gap-1">
          {funnel.map((step) => (
            <div key={step.key} className="flex flex-1 flex-col items-center px-1 text-center">
              <div className="text-[13px] font-medium leading-tight">{step.label}</div>
              <div className="mt-1 font-mono text-[12px] tabular-nums text-muted-foreground">
                {step.pct_of_total}% of total
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Horizontal funnel — left-to-right flow with decreasing widths.
 */
function HorizontalFunnel({
  funnel,
}: {
  funnel: ReturnType<typeof computeFunnel>;
}) {
  if (funnel.length === 0 || funnel[0].count === 0) {
    return (
      <p className="py-6 text-center text-[15px] text-muted-foreground">
        No leads in the selected window.
      </p>
    );
  }

  // Bars + labels share one horizontal-scroll container so they stay aligned and
  // never push the page width past the viewport.
  return (
    <div className="-mx-2 overflow-x-auto pb-2">
      <div className="mx-2 min-w-[700px] space-y-4">
        {/* Trapezoid-style horizontal funnel */}
        <div className="flex h-32 items-stretch gap-1">
          {funnel.map((step, i) => {
            const heightPct = Math.max(step.pct_of_top, step.count ? 18 : 8);
            const isFirst = i === 0;
            const isLast = i === funnel.length - 1;
            return (
              <Link
                key={step.key}
                href={`/pipeline#${step.key}`}
                className="group relative flex flex-1 flex-col items-center justify-end"
              >
                <div
                  className="relative flex w-full items-center justify-center overflow-hidden rounded-md border border-border bg-surface-2 transition group-hover:border-border-strong group-hover:bg-surface-2"
                  style={{ height: `${heightPct}%`, minHeight: 24 }}
                >
                  <div
                    className="absolute inset-0 opacity-50"
                    style={{
                      background: `linear-gradient(90deg, hsl(var(--brand)/0.${
                        isFirst ? 6 : isLast ? 1 : Math.max(6 - i, 1)
                      }), transparent)`,
                    }}
                  />
                  <span className="relative font-mono text-[18px] font-semibold tabular-nums">
                    {step.count}
                  </span>
                </div>
                {i < funnel.length - 1 && (
                  <div className="absolute -right-1 top-1/2 z-10 hidden -translate-y-1/2 lg:block">
                    <ArrowRight className="h-3 w-3 text-muted-foreground/40" />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
        <div className="flex items-start gap-1">
          {funnel.map((step, i) => (
            <div key={step.key} className="flex flex-1 flex-col items-center px-1 text-center">
              <div className="text-[13px] font-medium leading-tight">{step.label}</div>
              <div className="mt-1 font-mono text-[12px] tabular-nums text-muted-foreground">
                {step.pct_of_top}% of top
              </div>
              {i > 0 && step.drop_off_pct > 0 && (
                <div className="mt-1 inline-flex items-center gap-0.5 rounded-full border border-brand/30 bg-brand/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-brand">
                  ↓ {step.drop_off_pct}% drop
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
