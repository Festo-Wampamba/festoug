import { asc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { revalidateContent } from "@/lib/content";
import { db } from "@/lib/db";
import { workExperiences } from "@/lib/db/schema";
import { workExperienceSchema } from "@/lib/validations";

export async function GET() {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const rows = await db
    .select()
    .from(workExperiences)
    .orderBy(asc(workExperiences.sortOrder), asc(workExperiences.organization));
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const body = await req.json();
  const result = workExperienceSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", details: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const [row] = await db
    .insert(workExperiences)
    .values({
      ...result.data,
      location: result.data.location || null,
      description: result.data.description || null,
    })
    .returning();
  revalidateContent("experience");
  return NextResponse.json(row, { status: 201 });
}
