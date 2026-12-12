import { NextResponse, type NextRequest } from "next/server";
import {
  OIDC_TX_TTL_SECONDS,
  buildLoginRedirect,
  getAppOrigin,
  getOidcTxCookieName,
} from "@/lib/oidc";
import { isHttpsOrigin } from "@/lib/session";

export async function GET(req: NextRequest) {
  try {
    const callbackUrl = req.nextUrl.searchParams.get("callbackUrl");
    const { authorizationUrl, sealedCookie } = await buildLoginRedirect(callbackUrl);

    const response = NextResponse.redirect(authorizationUrl);
    response.cookies.set(getOidcTxCookieName(), sealedCookie, {
      httpOnly: true,
      secure: isHttpsOrigin(),
      sameSite: "lax",
      path: "/",
      maxAge: OIDC_TX_TTL_SECONDS,
    });

    return response;
  } catch (error) {
    console.error("[auth/login] failed to build authorization redirect:", error instanceof Error ? error.message : String(error));
    return NextResponse.redirect(new URL("/auth/signin?error=login", getAppOrigin()));
  }
}
