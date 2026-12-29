import { asc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { revalidateContent } from "@/lib/content";
import { db } from "@/lib/db";
import { skillProofLinks, skillProofs } from "@/lib/db/schema";
import { skillProofSchema } from "@/lib/validations";

export async function GET() {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const [rows, links] = await Promise.all([
    db.select().from(skillProofs).orderBy(asc(skillProofs.sortOrder), asc(skillProofs.startYear)),
    db.select().from(skillProofLinks),
  ]);

  const byProof = new Map<string, string[]>();
  for (const link of links) {
    const arr = byProof.get(link.proofId) ?? [];
    arr.push(link.skillId);
    byProof.set(link.proofId, arr);
  }

  return NextResponse.json(
    rows.map((row) => ({ ...row, skillIds: byProof.get(row.id) ?? [] }))
  );
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const body = await req.json();
  const result = skillProofSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", details: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { skillIds, ...values } = result.data;
  const [row] = await db
    .insert(skillProofs)
    .values({
      ...values,
      liveUrl: values.liveUrl || null,
      codeUrl: values.codeUrl || null,
      projectId: values.projectId || null,
    })
    .returning();

  if (skillIds && skillIds.length > 0) {
    await db
      .insert(skillProofLinks)
      .values(skillIds.map((skillId) => ({ skillId, proofId: row.id })))
      .onConflictDoNothing();
  }

  revalidateContent("skills");
  return NextResponse.json({ ...row, skillIds: skillIds ?? [] }, { status: 201 });
}
