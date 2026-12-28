import { asc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { revalidateContent } from "@/lib/content";
import { db } from "@/lib/db";
import { clientLogos } from "@/lib/db/schema";
import { clientLogoSchema } from "@/lib/validations";

export async function GET() {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const rows = await db
    .select()
    .from(clientLogos)
    .orderBy(asc(clientLogos.sortOrder), asc(clientLogos.name));
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const body = await req.json();
  const result = clientLogoSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", details: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const [row] = await db
    .insert(clientLogos)
    .values({
      ...result.data,
      websiteUrl: result.data.websiteUrl || null,
      wordmark: result.data.wordmark || null,
    })
    .returning();
  revalidateContent("clients");
  return NextResponse.json(row, { status: 201 });
}
