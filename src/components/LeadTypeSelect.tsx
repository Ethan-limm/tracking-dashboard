"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LEAD_TYPE_META, type LeadType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Check, ChevronDown } from "lucide-react";

// One distinct, readable tint per source — reuses the stage palette so the
// pairs stay high-contrast in both dark and light mode.
const TONES: Record<LeadType, { dot: string; hover: string; chip: string }> = {
  inbound: {
    dot: "bg-stage-inbound-fg",
    hover: "hover:bg-stage-inbound-bg hover:text-stage-inbound-fg",
    chip: "bg-stage-inbound-chip text-stage-inbound-fg",
  },
  warm_outbound: {
    dot: "bg-stage-outbound-fg",
    hover: "hover:bg-stage-outbound-bg hover:text-stage-outbound-fg",
    chip: "bg-stage-outbound-chip text-stage-outbound-fg",
  },
  self_book_dial: {
    dot: "bg-stage-booked-fg",
    hover: "hover:bg-stage-booked-bg hover:text-stage-booked-fg",
    chip: "bg-stage-booked-chip text-stage-booked-fg",
  },
  outbound_dial: {
    dot: "bg-stage-proposed-fg",
    hover: "hover:bg-stage-proposed-bg hover:text-stage-proposed-fg",
    chip: "bg-stage-proposed-chip text-stage-proposed-fg",
  },
};

// Approximate rendered height of the open menu (4 rows + padding); used to
// decide whether to flip the menu above the trigger near the viewport bottom.
const MENU_HEIGHT = 190;

type MenuPos = { left: number; top?: number; bottom?: number; minWidth: number };

export function LeadTypeSelect({
  value,
  onChange,
  chipTrigger = false,
  className,
}: {
  value: LeadType;
  onChange: (v: LeadType) => void;
  /** Render the trigger as a colored chip (table/cards) instead of an input-style box (form). */
  chipTrigger?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<MenuPos | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const openMenu = () => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const flipUp = window.innerHeight - r.bottom < MENU_HEIGHT && r.top > MENU_HEIGHT;
    setPos({
      left: r.left,
      minWidth: r.width,
      ...(flipUp
        ? { bottom: window.innerHeight - r.top + 4 }
        : { top: r.bottom + 4 }),
    });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    // Any scroll or resize invalidates the fixed position — just close.
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <div className={cn("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-md border text-left transition",
          chipTrigger
            ? cn("border-transparent px-2 py-1 text-[13px] font-medium", TONES[value].chip)
            : "border-border bg-surface-2 px-3 py-2 text-[15px] hover:border-border-strong",
        )}
      >
        <span className="flex items-center gap-2 truncate">
          <span className={cn("h-2 w-2 shrink-0 rounded-full", TONES[value].dot)} />
          {LEAD_TYPE_META[value].label}
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: "fixed",
              left: pos.left,
              top: pos.top,
              bottom: pos.bottom,
              minWidth: pos.minWidth,
            }}
            className="z-50 w-max rounded-lg border border-border bg-card p-1 shadow-xl"
          >
            {(Object.keys(LEAD_TYPE_META) as LeadType[]).map((v) => (
              <button
                key={v}
                type="button"
                role="option"
                aria-selected={v === value}
                onClick={() => {
                  onChange(v);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2 whitespace-nowrap rounded-md px-2.5 py-2 text-left text-[14px] transition",
                  TONES[v].hover,
                  v === value && TONES[v].chip,
                )}
              >
                <span className={cn("h-2 w-2 shrink-0 rounded-full", TONES[v].dot)} />
                <span className="flex-1">{LEAD_TYPE_META[v].label}</span>
                {v === value && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
