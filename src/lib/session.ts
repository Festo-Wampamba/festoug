import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { db, withRetry } from "@/lib/db";
import { sessions, users } from "@/lib/db/schema";

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const SESSION_RENEW_THRESHOLD_MS = 15 * 24 * 60 * 60 * 1000; // extend when < 15 days left

export type SessionUser = {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: "ADMIN" | "CUSTOMER";
  accountStatus: "ACTIVE" | "SUSPENDED" | "BANNED";
  emailVerified: boolean;
};

export type AppSession = {
  sessionId: string;
  idToken: string | null;
  user: SessionUser;
};

export function isHttpsOrigin(): boolean {
  const url = process.env.NEXT_PUBLIC_APP_URL?.trim() || "";
  return url.startsWith("https://");
}

export function getSessionCookieName(): string {
  return isHttpsOrigin() ? "__Host-festoug_session" : "festoug_session";
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(params: {
  userId: string;
  idToken?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{ token: string; expiresAt: Date }> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    userId: params.userId,
    tokenHash,
    idToken: params.idToken ?? null,
    ipAddress: params.ipAddress ?? null,
    userAgent: params.userAgent ?? null,
    expiresAt,
  });

  return { token, expiresAt };
}

export async function getSessionFromToken(token: string | undefined): Promise<AppSession | null> {
  if (!token || token.length < 16) return null;

  const tokenHash = hashSessionToken(token);
  const now = new Date();

  const rows = await withRetry((d) =>
    d
      .select({
        sessionId: sessions.id,
        expiresAt: sessions.expiresAt,
        idToken: sessions.idToken,
        userId: users.id,
        name: users.name,
        email: users.email,
        image: users.image,
        role: users.role,
        accountStatus: users.accountStatus,
        emailVerified: users.emailVerified,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
      .limit(1)
  );

  const row = rows[0];
  if (!row) return null;

  // Sliding 30-day renewal once a session crosses the halfway mark
  if (row.expiresAt.getTime() - now.getTime() < SESSION_RENEW_THRESHOLD_MS) {
    const renewedUntil = new Date(now.getTime() + SESSION_TTL_MS);
    db.update(sessions)
      .set({ expiresAt: renewedUntil, updatedAt: now })
      .where(eq(sessions.id, row.sessionId))
      .catch((err) => {
        console.warn("[session] sliding renewal failed:", err instanceof Error ? err.message : String(err));
      });
  }

  return {
    sessionId: row.sessionId,
    idToken: row.idToken ?? null,
    user: {
      id: row.userId,
      name: row.name ?? null,
      email: row.email,
      image: row.image ?? null,
      role: row.role,
      accountStatus: row.accountStatus,
      emailVerified: row.emailVerified,
    },
  };
}

export async function getSessionFromCookies(): Promise<AppSession | null> {
  const store = await cookies();
  const token = store.get(getSessionCookieName())?.value;
  return getSessionFromToken(token);
}

export async function getSessionFromRequest(req: NextRequest): Promise<AppSession | null> {
  const token = req.cookies.get(getSessionCookieName())?.value;
  return getSessionFromToken(token);
}

export async function deleteSessionByToken(
  token: string | undefined
): Promise<{ idToken: string | null }> {
  if (!token) return { idToken: null };
  const tokenHash = hashSessionToken(token);

  const deleted = await db
    .delete(sessions)
    .where(eq(sessions.tokenHash, tokenHash))
    .returning({ idToken: sessions.idToken });

  return { idToken: deleted[0]?.idToken ?? null };
}

export async function deleteUserSessions(userId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

export function setSessionCookie(response: NextResponse, token: string, expiresAt: Date): void {
  response.cookies.set(getSessionCookieName(), token, {
    httpOnly: true,
    secure: isHttpsOrigin(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(getSessionCookieName(), "", {
    httpOnly: true,
    secure: isHttpsOrigin(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
