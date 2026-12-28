import { asc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { revalidateContent } from "@/lib/content";
import { db } from "@/lib/db";
import { educationEntries } from "@/lib/db/schema";
import { educationSchema } from "@/lib/validations";

export async function GET() {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const rows = await db
    .select()
    .from(educationEntries)
    .orderBy(asc(educationEntries.sortOrder), asc(educationEntries.institution));
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const body = await req.json();
  const result = educationSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", details: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const [row] = await db
    .insert(educationEntries)
    .values({
      ...result.data,
      statusLabel: result.data.statusLabel || null,
      description: result.data.description || null,
    })
    .returning();
  revalidateContent("education");
  return NextResponse.json(row, { status: 201 });
}
