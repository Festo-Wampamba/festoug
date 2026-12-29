import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { clientKey, getClientIp, rateLimit } from "@/lib/rate-limit";
import { findHumanByEmail, isCustomLoginEnabled, triggerPasswordReset } from "@/lib/zitadel-session";

const forgotSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(200),
});

export async function POST(req: NextRequest) {
  if (!isCustomLoginEnabled()) {
    return NextResponse.json({ error: "Password reset is not configured." }, { status: 503 });
  }

  const ip = getClientIp(req);
  const { success: allowed } = await rateLimit(clientKey("session-forgot", ip), { limit: 6, windowSeconds: 60 });
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a minute." }, { status: 429 });
  }

  const parsed = forgotSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  // Always return the same generic message to prevent email enumeration.
  const human = await findHumanByEmail(parsed.data.email);
  if (human?.userId) {
    await triggerPasswordReset(human.userId).catch(() => null);
  }

  return NextResponse.json({
    status: "ok",
    message: "If an account exists for that email, a password reset link is on its way.",
  });
}
