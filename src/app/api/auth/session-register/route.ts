import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { clientKey, getClientIp, rateLimit } from "@/lib/rate-limit";
import { isCustomLoginEnabled, registerHumanUser } from "@/lib/zitadel-session";

const registerSchema = z.object({
  name: z.string().trim().min(1, "Full name is required").max(100),
  email: z.string().trim().email("Enter a valid email address").max(200),
  password: z.string().min(12, "Password must be at least 12 characters").max(500),
});

export async function POST(req: NextRequest) {
  if (!isCustomLoginEnabled()) {
    return NextResponse.json({ error: "Direct sign-up is not configured." }, { status: 503 });
  }

  const ip = getClientIp(req);
  const { success: allowed } = await rateLimit(clientKey("session-register", ip), { limit: 6, windowSeconds: 60 });
  if (!allowed) {
    return NextResponse.json({ error: "Too many sign-up attempts. Please try again shortly." }, { status: 429 });
  }

  const parsed = registerSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message || "Please check your details.";
    return NextResponse.json({ error: firstError }, { status: 400 });
  }

  const res = await registerHumanUser(parsed.data);
  if (!res.ok) {
    const msg = res.status === 409 ? "An account with this email already exists." : "Could not create account. Please try again.";
    return NextResponse.json({ error: msg }, { status: res.status === 409 ? 409 : 400 });
  }

  return NextResponse.json({
    status: "verification_sent",
    message: "Account created! Check your inbox for the verification email, then sign in.",
  });
}
