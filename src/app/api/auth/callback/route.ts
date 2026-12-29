import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { bannedEmails, users } from "@/lib/db/schema";
import {
  completeLoginCallback,
  getAppOrigin,
  getOidcTxCookieName,
} from "@/lib/oidc";
import { createSession, isHttpsOrigin, setSessionCookie } from "@/lib/session";
import { getClientIp } from "@/lib/rate-limit";

function clearOidcTxCookie(response: NextResponse) {
  response.cookies.set(getOidcTxCookieName(), "", {
    httpOnly: true,
    secure: isHttpsOrigin(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function GET(req: NextRequest) {
  const origin = getAppOrigin();
  const redirectError = (code: string) => {
    const res = NextResponse.redirect(new URL(`/auth/signin?error=${code}`, origin));
    clearOidcTxCookie(res);
    return res;
  };

  try {
    if (req.nextUrl.searchParams.has("error")) {
      return redirectError("cancelled");
    }

    const sealedCookie = req.cookies.get(getOidcTxCookieName())?.value;
    if (!sealedCookie) {
      console.warn("[auth/callback] missing OIDC transaction cookie:", getOidcTxCookieName());
      return redirectError("callback");
    }
    const result = await completeLoginCallback(req.nextUrl, sealedCookie);
    if (!result) {
      console.warn("[auth/callback] completeLoginCallback returned null (expired/invalid tx or missing claims)");
      return redirectError("callback");
    }

    if (!result.identity.ok) {
      return redirectError(
        result.identity.reason === "unverified_email" ? "unverified" : "callback"
      );
    }

    const { sub, email, name, image, role } = result.identity;

    // Block permanently banned email addresses before linking or creating a user
    const [banned] = await db
      .select({ id: bannedEmails.id })
      .from(bannedEmails)
      .where(eq(bannedEmails.email, email))
      .limit(1);

    if (banned) {
      const res = NextResponse.redirect(new URL("/banned", origin));
      clearOidcTxCookie(res);
      return res;
    }

    // 1. Match by Zitadel `sub` first; 2. fall back to verified email; 3. create user
    let [user] = await db
      .select()
      .from(users)
      .where(eq(users.zitadelId, sub))
      .limit(1);

    if (!user) {
      [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
    }

    if (user) {
      if (user.accountStatus === "BANNED") {
        const res = NextResponse.redirect(new URL("/banned", origin));
        clearOidcTxCookie(res);
        return res;
      }

      const [updated] = await db
        .update(users)
        .set({
          zitadelId: sub,
          email,
          emailVerified: true,
          role,
          image: user.image ?? image,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id))
        .returning();
      user = updated ?? user;
    } else {
      const [created] = await db
        .insert(users)
        .values({
          zitadelId: sub,
          email,
          name,
          image,
          emailVerified: true,
          role,
        })
        .returning();
      user = created;
    }

    const { token, expiresAt } = await createSession({
      userId: user.id,
      idToken: result.idToken,
      ipAddress: getClientIp(req),
      userAgent: req.headers.get("user-agent"),
    });

    const destination =
      user.role === "ADMIN" && result.callbackUrl === "/dashboard"
        ? "/admin"
        : result.callbackUrl;

    const response = NextResponse.redirect(new URL(destination, origin));
    clearOidcTxCookie(response);
    setSessionCookie(response, token, expiresAt);
    return response;
  } catch (error) {
    console.error("[auth/callback] sign-in failed:", error instanceof Error ? error.message : String(error));
    return redirectError("callback");
  }
}
