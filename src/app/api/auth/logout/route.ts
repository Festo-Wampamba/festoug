import { NextResponse, type NextRequest } from "next/server";
import {
  clearSessionCookie,
  deleteSessionByToken,
  getSessionCookieName,
} from "@/lib/session";
import { buildZitadelLogoutUrl } from "@/lib/oidc";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(getSessionCookieName())?.value;
  let idToken: string | null = null;

  try {
    const deleted = await deleteSessionByToken(token);
    idToken = deleted.idToken;
  } catch (error) {
    console.error("[auth/logout] failed to delete session:", error instanceof Error ? error.message : String(error));
  }

  const redirectUrl = await buildZitadelLogoutUrl(idToken);
  const response = NextResponse.json(
    { redirectUrl },
    { headers: { "Cache-Control": "no-store" } }
  );
  clearSessionCookie(response);
  return response;
}
