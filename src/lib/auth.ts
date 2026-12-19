import { NextResponse } from "next/server";
import { getSessionFromCookies, type SessionUser } from "@/lib/session";

export type { SessionUser };

/**
 * Server-side session helper returning the stable `{ user }` shape consumed
 * across all route handlers and server components.
 * Backed by hand-written hashed cookie sessions + Zitadel OIDC.
 */
export async function auth(): Promise<{ user: SessionUser } | null> {
  const session = await getSessionFromCookies();
  if (!session?.user) return null;
  return { user: session.user };
}

/**
 * Admin gate for API route handlers. Returns the session for an admin, or a
 * 403 response to return as-is:
 *   const session = await requireAdmin();
 *   if (session instanceof NextResponse) return session;
 */
export async function requireAdmin() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return session;
}
