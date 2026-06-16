import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Parse APP_USERS in the form "user1:pass1,user2:pass2".
// Password may contain ":" (everything after the first ":" is the password).
function parseUsers(): Map<string, string> {
  const users = new Map<string, string>();
  const raw = process.env.APP_USERS;
  if (raw) {
    for (const entry of raw.split(",")) {
      const trimmed = entry.trim();
      if (!trimmed) continue;
      const idx = trimmed.indexOf(":");
      if (idx <= 0) continue;
      const user = trimmed.slice(0, idx).trim();
      const pass = trimmed.slice(idx + 1);
      if (user && pass) users.set(user, pass);
    }
  } else {
    // Legacy single-user fallback
    const u = process.env.APP_USERNAME;
    const p = process.env.APP_PASSWORD;
    if (u && p) users.set(u, p);
  }
  return users;
}

export async function POST(req: Request) {
  const users = parseUsers();
  if (users.size === 0) return NextResponse.json({ ok: true });

  let body: { username?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
  }

  const stored = body.username ? users.get(body.username.trim()) : undefined;
  if (!stored || stored !== body.password) {
    return NextResponse.json(
      { ok: false, error: "Incorrect username or password" },
      { status: 401 },
    );
  }

  const res = NextResponse.json({ ok: true, user: body.username });
  res.cookies.set("td_session", "ok", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  res.cookies.set("td_user", body.username!.trim(), {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
