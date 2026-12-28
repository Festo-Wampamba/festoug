import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { db } from "@/lib/db";
import { bannedEmails, users } from "@/lib/db/schema";
import { clientKey, getClientIp, rateLimit } from "@/lib/rate-limit";
import { createSession, isHttpsOrigin, setSessionCookie } from "@/lib/session";
import {
  getMfaTxCookieName,
  getUserById,
  hasAdminProjectGrant,
  isCustomLoginEnabled,
  unsealMfaChallenge,
  verifySessionTotp,
} from "@/lib/zitadel-session";

const totpSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app."),
});

export async function POST(req: NextRequest) {
  if (!isCustomLoginEnabled()) {
    return NextResponse.json({ error: "Direct sign-in is not configured." }, { status: 503 });
  }

  const ip = getClientIp(req);
  const { success: allowed } = await rateLimit(clientKey("session-totp", ip), { limit: 10, windowSeconds: 60 });
  if (!allowed) {
    return NextResponse.json({ error: "Too many verification attempts. Please wait a minute." }, { status: 429 });
  }

  const challenge = unsealMfaChallenge(req.cookies.get(getMfaTxCookieName())?.value);
  if (!challenge) {
    return NextResponse.json({ error: "Your sign-in session expired. Please sign in again." }, { status: 401 });
  }

  const parsed = totpSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid 6-digit authenticator code." }, { status: 400 });
  }

  const verified = await verifySessionTotp(
    challenge.sessionId,
    challenge.sessionToken,
    parsed.data.code
  );
  if (!verified.ok) {
    return NextResponse.json({ error: "Invalid verification code. Please try again." }, { status: 401 });
  }

  const targetUser = await getUserById(challenge.userId);
  const email = targetUser?.human?.email?.email?.trim().toLowerCase() ?? "";
  if (!targetUser || !email || targetUser.human?.email?.isVerified !== true) {
    return NextResponse.json({ error: "Could not load verified account details." }, { status: 403 });
  }

  const [banned] = await db
    .select({ id: bannedEmails.id })
    .from(bannedEmails)
    .where(eq(bannedEmails.email, email))
    .limit(1);
  if (banned) {
    return NextResponse.json({ error: "This account has been suspended." }, { status: 403 });
  }

  const name =
    targetUser.human?.profile?.displayName ||
    [targetUser.human?.profile?.givenName, targetUser.human?.profile?.familyName]
      .filter(Boolean)
      .join(" ") ||
    email.split("@")[0];

  // TOTP verified in this request -> safe to honor the Zitadel `admin` project grant.
  const role: "ADMIN" | "CUSTOMER" = (await hasAdminProjectGrant(challenge.userId))
    ? "ADMIN"
    : "CUSTOMER";

  let [user] = await db.select().from(users).where(eq(users.zitadelId, challenge.userId)).limit(1);
  if (!user) {
    [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  }

  if (user) {
    if (user.accountStatus === "BANNED") {
      return NextResponse.json({ error: "This account has been suspended." }, { status: 403 });
    }
    const [updated] = await db
      .update(users)
      .set({ zitadelId: challenge.userId, email, emailVerified: true, role, updatedAt: new Date() })
      .where(eq(users.id, user.id))
      .returning();
    user = updated ?? user;
  } else {
    const [created] = await db
      .insert(users)
      .values({ zitadelId: challenge.userId, email, name, emailVerified: true, role })
      .returning();
    user = created;
  }

  const { token, expiresAt } = await createSession({
    userId: user.id,
    idToken: null,
    ipAddress: ip,
    userAgent: req.headers.get("user-agent"),
  });

  const redirectTo =
    user.role === "ADMIN" && challenge.callbackUrl === "/dashboard"
      ? "/admin"
      : challenge.callbackUrl;

  const res = NextResponse.json({ status: "ok", redirectTo });
  res.cookies.set(getMfaTxCookieName(), "", {
    httpOnly: true,
    secure: isHttpsOrigin(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  setSessionCookie(res, token, expiresAt);
  return res;
}
