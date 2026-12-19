import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionFromRequest } from "@/lib/session";

/**
 * Auth gate (hand-written cookie sessions + Zitadel OIDC) — Next 16 proxy convention.
 *
 * Zitadel only issues sessions after email verification (`email_verified === true`
 * is enforced in /api/auth/callback), so every active session belongs to a verified user.
 */
export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const session = await getSessionFromRequest(req);
  const user = session?.user;

  const isLoggedIn = !!user;
  const role = user?.role;
  const accountStatus = user?.accountStatus;

  const method = req.method.toUpperCase();
  const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  const isApiRoute = pathname.startsWith("/api/") && !pathname.startsWith("/api/auth");

  // ── Banned users: blocked everywhere ────────────────────────────────────
  if (isLoggedIn && accountStatus === "BANNED") {
    if (isMutation && isApiRoute) {
      return NextResponse.json(
        { error: "Your account has been permanently suspended." },
        { status: 403 }
      );
    }
    if (
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/trial") ||
      pathname.startsWith("/admin") ||
      pathname.startsWith("/api/admin") ||
      pathname.startsWith("/api/checkout")
    ) {
      return NextResponse.redirect(new URL("/banned", req.url));
    }
  }

  // ── Suspended users: read-only (block API writes) ───────────────────────
  if (isLoggedIn && accountStatus === "SUSPENDED" && isMutation && isApiRoute) {
    return NextResponse.json(
      { error: "Your account is temporarily suspended. You can only view content." },
      { status: 403 }
    );
  }

  // ── Already signed in → bounce away from /auth/signin ───────────────────
  if (isLoggedIn && pathname.startsWith("/auth")) {
    const dest = role === "ADMIN" ? "/admin" : "/dashboard";
    return NextResponse.redirect(new URL(dest, req.url));
  }

  // ── Customer dashboard / trial ──────────────────────────────────────────
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/trial")) {
    if (!isLoggedIn) {
      const signInUrl = new URL("/auth/signin", req.url);
      signInUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(signInUrl);
    }
    if (role === "ADMIN") {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
  }

  // ── Admin routes ────────────────────────────────────────────────────────
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/auth/signin", req.url));
    }
    if (role !== "ADMIN") {
      return NextResponse.redirect(new URL("/?error=forbidden", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  // Only the paths this gate actually acts on. Public pages do not pay for a
  // session lookup on every request.
  matcher: [
    "/dashboard/:path*",
    "/trial/:path*",
    "/admin/:path*",
    "/auth/:path*",
    "/api/((?!auth/|health$).*)",
  ],
};
