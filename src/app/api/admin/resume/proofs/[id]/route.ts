import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { revalidateContent } from "@/lib/content";
import { db } from "@/lib/db";
import { skillProofLinks, skillProofs } from "@/lib/db/schema";
import { skillProofSchema } from "@/lib/validations";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
  const body = await req.json();
  const result = skillProofSchema.partial().safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", details: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { skillIds, ...values } = result.data;
  const [updated] = await db
    .update(skillProofs)
    .set({
      ...values,
      ...(values.liveUrl !== undefined ? { liveUrl: values.liveUrl || null } : {}),
      ...(values.codeUrl !== undefined ? { codeUrl: values.codeUrl || null } : {}),
      ...(values.projectId !== undefined ? { projectId: values.projectId || null } : {}),
      updatedAt: new Date(),
    })
    .where(eq(skillProofs.id, id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Skill proof not found" }, { status: 404 });
  }

  if (skillIds !== undefined) {
    await db.delete(skillProofLinks).where(eq(skillProofLinks.proofId, id));
    if (skillIds.length > 0) {
      await db
        .insert(skillProofLinks)
        .values(skillIds.map((skillId) => ({ skillId, proofId: id })))
        .onConflictDoNothing();
    }
  }

  revalidateContent("skills");
  return NextResponse.json({ ...updated, skillIds });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
  await db.delete(skillProofs).where(eq(skillProofs.id, id));
  revalidateContent("skills");
  return NextResponse.json({ success: true });
}
