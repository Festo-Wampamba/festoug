import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { revalidateContent } from "@/lib/content";
import { db } from "@/lib/db";
import { skillProofLinks, skills } from "@/lib/db/schema";
import { skillSchema } from "@/lib/validations";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
  const body = await req.json();
  const result = skillSchema.partial().safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", details: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { proofIds, ...values } = result.data;
  const [updated] = await db
    .update(skills)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(skills.id, id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  }

  if (proofIds !== undefined) {
    await db.delete(skillProofLinks).where(eq(skillProofLinks.skillId, id));
    if (proofIds.length > 0) {
      await db
        .insert(skillProofLinks)
        .values(proofIds.map((proofId) => ({ skillId: id, proofId })))
        .onConflictDoNothing();
    }
  }

  revalidateContent("skills");
  return NextResponse.json({ ...updated, proofIds });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
  await db.delete(skills).where(eq(skills.id, id));
  revalidateContent("skills");
  return NextResponse.json({ success: true });
}
