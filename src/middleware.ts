import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Multi-user gate via APP_USERS="user1:pass1,user2:pass2" (or legacy single-user
// via APP_USERNAME + APP_PASSWORD). If neither is set, the gate is disabled.
export function middleware(req: NextRequest) {
  const gate =
    process.env.APP_USERS || process.env.APP_USERNAME || process.env.APP_PASSWORD;
  if (!gate) return NextResponse.next();

  const { pathname } = req.nextUrl;

  // Always allow the login page + login/logout API
  if (
    pathname === "/login" ||
    pathname.startsWith("/api/login") ||
    pathname.startsWith("/api/logout")
  ) {
    return NextResponse.next();
  }

  const session = req.cookies.get("td_session");
  if (session?.value === "ok") return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.searchParams.set("from", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next.js internals + static assets so they always load
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
