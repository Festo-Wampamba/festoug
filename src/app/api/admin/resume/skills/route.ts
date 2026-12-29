import { asc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { revalidateContent } from "@/lib/content";
import { db } from "@/lib/db";
import { skillProofLinks, skills } from "@/lib/db/schema";
import { skillSchema } from "@/lib/validations";

export async function GET() {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const [rows, links] = await Promise.all([
    db.select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.name)),
    db.select().from(skillProofLinks),
  ]);

  const bySkill = new Map<string, string[]>();
  for (const link of links) {
    const arr = bySkill.get(link.skillId) ?? [];
    arr.push(link.proofId);
    bySkill.set(link.skillId, arr);
  }

  return NextResponse.json(
    rows.map((row) => ({ ...row, proofIds: bySkill.get(row.id) ?? [] }))
  );
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const body = await req.json();
  const result = skillSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", details: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { proofIds, ...values } = result.data;
  const [row] = await db.insert(skills).values(values).returning();

  if (proofIds && proofIds.length > 0) {
    await db
      .insert(skillProofLinks)
      .values(proofIds.map((proofId) => ({ skillId: row.id, proofId })))
      .onConflictDoNothing();
  }

  revalidateContent("skills");
  return NextResponse.json({ ...row, proofIds: proofIds ?? [] }, { status: 201 });
}
