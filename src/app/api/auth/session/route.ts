import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/session";

export async function GET() {
  const session = await getSessionFromCookies();
  return NextResponse.json(
    { user: session?.user ?? null },
    { headers: { "Cache-Control": "no-store" } }
  );
}
