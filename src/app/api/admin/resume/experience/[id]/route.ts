import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { revalidateContent } from "@/lib/content";
import { db } from "@/lib/db";
import { workExperiences } from "@/lib/db/schema";
import { workExperienceSchema } from "@/lib/validations";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
  const body = await req.json();
  const result = workExperienceSchema.partial().safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", details: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(workExperiences)
    .set({
      ...result.data,
      ...(result.data.location !== undefined ? { location: result.data.location || null } : {}),
      ...(result.data.description !== undefined ? { description: result.data.description || null } : {}),
      updatedAt: new Date(),
    })
    .where(eq(workExperiences.id, id))
    .returning();
  revalidateContent("experience");

  if (!updated) {
    return NextResponse.json({ error: "Work experience entry not found" }, { status: 404 });
  }
  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
  await db.delete(workExperiences).where(eq(workExperiences.id, id));
  revalidateContent("experience");
  return NextResponse.json({ success: true });
}
