"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, User } from "lucide-react";
import { BRANDING } from "@/config/branding";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get("from") || "/";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        router.push(from);
        router.refresh();
      } else {
        setError("Incorrect username or password.");
        setLoading(false);
      }
    } catch {
      setError("Something went wrong. Try again.");
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-[calc(100vh-57px)] items-center justify-center overflow-hidden px-6">
      <div className="pointer-events-none absolute inset-0 bg-grid bg-grid bg-grid-fade opacity-30" />
      <div className="pointer-events-none absolute inset-x-0 -top-24 h-64 bg-gradient-to-b from-brand/10 via-brand/5 to-transparent" />

      <form
        onSubmit={onSubmit}
        className="relative w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-subtle"
      >
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-black text-[12px] font-bold tracking-widest text-white">
            {BRANDING.initials}
          </div>
          <div className="leading-tight">
            <div className="text-[15px] font-semibold tracking-tight">{BRANDING.name}</div>
            <div className="text-[12px] uppercase tracking-[0.18em] text-muted-foreground">
              Setting Tracker
            </div>
          </div>
        </div>

        <div className="mb-1 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" />
          <span className="text-[13px] font-semibold uppercase tracking-[0.18em] text-amber-500/90">
            Restricted access
          </span>
        </div>
        <h1 className="text-[1.6rem] font-semibold leading-tight tracking-[-0.02em]">
          Sign in
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
          {`Internal tool for ${BRANDING.name}.`}
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-[13px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              Username
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoFocus
                className="w-full !pl-9"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                autoComplete="current-password"
                className="w-full !pl-9"
              />
            </div>
          </div>

          {error && (
            <p className="text-[14px] text-brand">{error}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !username || !password}
          className="mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-brand px-5 py-2.5 text-[15px] font-medium text-brand-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
