"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { hasSupabase } from "@/lib/supabase";
import { BRANDING } from "@/config/branding";
import { LogOut, Moon, Sun } from "lucide-react";

const TABS = [
  { href: "/", label: "Dashboard", short: "Home" },
  { href: "/pipeline", label: "DM Setting", short: "DM" },
  { href: "/dialing", label: "Dialing", short: "Dial" },
  { href: "/input", label: "Input", short: "Input" },
  { href: "/eod", label: "EOD", short: "EOD" },
];

function readUser(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)td_user=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<string | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    setUser(readUser());
  }, [pathname]);

  useEffect(() => {
    try {
      setTheme(window.localStorage.getItem("theme") === "light" ? "light" : "dark");
    } catch {
      /* ignore */
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    const cls = document.documentElement.classList;
    cls.toggle("dark", next === "dark");
    cls.toggle("light", next === "light");
    try {
      window.localStorage.setItem("theme", next);
    } catch {
      /* ignore */
    }
  };

  if (pathname === "/login") return null;

  const onLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur-md pt-[env(safe-area-inset-top)]">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 sm:px-6 sm:py-3 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-black text-[12px] font-bold tracking-widest text-white">
            {BRANDING.initials}
          </div>
          <div className="hidden leading-tight sm:block">
            <div className="text-[15px] font-semibold tracking-tight">{BRANDING.name}</div>
            <div className="text-[12px] uppercase tracking-[0.18em] text-muted-foreground">
              Setting Tracker
            </div>
          </div>
        </Link>
        <nav className="flex min-w-0 items-center gap-0.5">
          {TABS.map((t) => {
            const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={cn(
                  "inline-flex min-h-[36px] items-center rounded-md px-1.5 py-1.5 text-[13px] transition sm:px-3 sm:text-[15px]",
                  active
                    ? "bg-surface-2 text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span className="sm:hidden">{t.short}</span>
                <span className="hidden sm:inline">{t.label}</span>
              </Link>
            );
          })}
          <span
            className={cn(
              "ml-1 hidden rounded-full border px-2 py-0.5 text-[12px] font-medium uppercase tracking-wider sm:ml-3 sm:inline-block",
              hasSupabase
                ? "border-success/30 bg-success/10 text-success"
                : "border-border bg-surface-2 text-muted-foreground",
            )}
            title={hasSupabase ? "Connected to Supabase" : "Using local browser storage"}
          >
            {hasSupabase ? "Live" : "Local"}
          </span>
          {user && (
            <span
              className="ml-1 hidden rounded-full border border-border bg-surface-2 px-2 py-0.5 text-[12px] font-medium uppercase tracking-wider text-muted-foreground sm:inline-block"
              title={`Signed in as ${user}`}
            >
              {user}
            </span>
          )}
          <button
            onClick={toggleTheme}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle dark/light mode"
            className="ml-0.5 inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={onLogout}
            title="Log out"
            aria-label="Log out"
            className="ml-0.5 inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1 rounded-md p-1.5 text-[13px] text-muted-foreground transition hover:bg-muted hover:text-foreground sm:ml-1 sm:px-2"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Log out</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
