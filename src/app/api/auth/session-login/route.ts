import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { db } from "@/lib/db";
import { bannedEmails, users } from "@/lib/db/schema";
import { safeCallbackUrl } from "@/lib/oidc";
import { clientKey, getClientIp, rateLimit } from "@/lib/rate-limit";
import { createSession, isHttpsOrigin, setSessionCookie } from "@/lib/session";
import {
  createPasswordSession,
  findHumanByEmail,
  findHumanByUsername,
  getMfaTxCookieName,
  getSessionInfo,
  getUserAuthMethods,
  getUserById,
  isCustomLoginEnabled,
  MFA_TX_TTL_SECONDS,
  sealMfaChallenge,
} from "@/lib/zitadel-session";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email or username is required").max(200),
  password: z.string().min(1, "Password is required").max(500),
  callbackUrl: z.string().optional(),
});

export async function POST(req: NextRequest) {
  if (!isCustomLoginEnabled()) {
    return NextResponse.json({ error: "Direct sign-in is not configured." }, { status: 503 });
  }

  const ip = getClientIp(req);
  const { success: allowed } = await rateLimit(clientKey("session-login", ip), { limit: 12, windowSeconds: 60 });
  if (!allowed) {
    return NextResponse.json({ error: "Too many sign-in attempts. Please wait a minute." }, { status: 429 });
  }

  const parsed = loginSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  }

  const identifier = parsed.data.email.toLowerCase();
  const callbackUrl = safeCallbackUrl(parsed.data.callbackUrl);

  // Support signing in with either email or Zitadel username (e.g. `festo.admin`).
  const human = identifier.includes("@")
    ? await findHumanByEmail(identifier)
    : await findHumanByUsername(identifier);
  const loginName = human?.username || identifier;

  const sessionRes = await createPasswordSession(loginName, parsed.data.password);
  if (!sessionRes.ok) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  let targetUser = human;
  if (!targetUser?.userId) {
    const info = await getSessionInfo(sessionRes.data.sessionId);
    const uid = info.ok ? info.data.session?.factors?.user?.id : undefined;
    if (uid) targetUser = await getUserById(uid);
  }
  if (!targetUser?.userId) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  const email = (targetUser.human?.email?.email || identifier).trim().toLowerCase();
  const isVerified = targetUser.human?.email?.isVerified === true;
  if (!isVerified) {
    return NextResponse.json(
      { error: "Please verify your email address before signing in. Check your inbox." },
      { status: 403 }
    );
  }

  const [banned] = await db
    .select({ id: bannedEmails.id })
    .from(bannedEmails)
    .where(eq(bannedEmails.email, email))
    .limit(1);
  if (banned) {
    return NextResponse.json({ error: "This account has been suspended." }, { status: 403 });
  }

  // Require TOTP verification when the user has TOTP enrolled.
  const methods = await getUserAuthMethods(targetUser.userId);
  if (methods.includes("AUTHENTICATION_METHOD_TYPE_TOTP")) {
    const sealed = sealMfaChallenge({
      sessionId: sessionRes.data.sessionId,
      sessionToken: sessionRes.data.sessionToken,
      userId: targetUser.userId,
      callbackUrl,
      createdAt: Date.now(),
    });
    const res = NextResponse.json({ status: "mfa_required" });
    res.cookies.set(getMfaTxCookieName(), sealed, {
      httpOnly: true,
      secure: isHttpsOrigin(),
      sameSite: "lax",
      path: "/",
      maxAge: MFA_TX_TTL_SECONDS,
    });
    return res;
  }

  // No MFA verified — never grant ADMIN role without MFA!
  const name =
    targetUser.human?.profile?.displayName ||
    [targetUser.human?.profile?.givenName, targetUser.human?.profile?.familyName]
      .filter(Boolean)
      .join(" ") ||
    email.split("@")[0];

  // Never grant ADMIN without MFA verification in the active session.
  const role: "ADMIN" | "CUSTOMER" = "CUSTOMER";

  let [user] = await db.select().from(users).where(eq(users.zitadelId, targetUser.userId)).limit(1);
  if (!user) {
    [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  }

  if (user) {
    if (user.accountStatus === "BANNED") {
      return NextResponse.json({ error: "This account has been suspended." }, { status: 403 });
    }
    const [updated] = await db
      .update(users)
      .set({ zitadelId: targetUser.userId, email, emailVerified: true, role, updatedAt: new Date() })
      .where(eq(users.id, user.id))
      .returning();
    user = updated ?? user;
  } else {
    const [created] = await db
      .insert(users)
      .values({ zitadelId: targetUser.userId, email, name, emailVerified: true, role })
      .returning();
    user = created;
  }

  const { token, expiresAt } = await createSession({
    userId: user.id,
    idToken: null,
    ipAddress: ip,
    userAgent: req.headers.get("user-agent"),
  });

  const res = NextResponse.json({ status: "ok", redirectTo: callbackUrl });
  setSessionCookie(res, token, expiresAt);
  return res;
}
