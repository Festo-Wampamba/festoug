import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookieName, getSessionFromRequest } from "@/lib/session";

// Only HTML routes need a nonce. Forward the same policy to Next so its
// bootstrap and streaming scripts receive the per-response nonce as well.
function renderPage(req: NextRequest) {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const dev = process.env.NODE_ENV === "development";
  const policy = [
    "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "script-src-attr 'none'",
  ].join("; ");
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  // Keep edge email rewriting from injecting a decoder without the page nonce.
  // Only opt anonymous public GETs into origin gzip. The standalone server
  // restores no-transform before sending headers to the edge.
  const compress = process.env.FESTO_ORIGIN_COMPRESSION === "1" &&
    req.method === "GET" && !req.cookies.has(getSessionCookieName()) &&
    /^\/(?:$|(?:services|resume|portfolio|blog|store|contact|get-started|testimonials)(?:\/|$))/.test(req.nextUrl.pathname);
  if (compress) response.headers.set("X-Origin-Compression", "1");
  response.headers.set("Cache-Control", compress ? "private, no-store" : "private, no-store, no-transform");
  return response;
}

/**
 * Auth gate (hand-written cookie sessions + Zitadel OIDC) — Next 16 proxy convention.
 *
 * Zitadel only issues sessions after email verification (`email_verified === true`
 * is enforced in /api/auth/callback), so every active session belongs to a verified user.
 */
export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const api = pathname.startsWith("/api/");
  if (!api && !/^\/(dashboard|trial|admin|auth)(?:\/|$)/.test(pathname)) {
    return renderPage(req);
  }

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

  return api ? NextResponse.next() : renderPage(req);
}

export const config = {
  matcher: [
    "/((?!api/|_next/|images/|audio/|video/|fonts/|favicon.ico|icon.png|icon.svg|apple-icon.png|manifest.webmanifest|robots.txt|sitemap.xml|festoug.pdf).*)",
    "/api/((?!auth/|health$).*)",
  ],
};
