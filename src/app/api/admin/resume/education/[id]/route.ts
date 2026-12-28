import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { revalidateContent } from "@/lib/content";
import { db } from "@/lib/db";
import { educationEntries } from "@/lib/db/schema";
import { educationSchema } from "@/lib/validations";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
  const body = await req.json();
  const result = educationSchema.partial().safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", details: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(educationEntries)
    .set({
      ...result.data,
      ...(result.data.statusLabel !== undefined ? { statusLabel: result.data.statusLabel || null } : {}),
      ...(result.data.description !== undefined ? { description: result.data.description || null } : {}),
      updatedAt: new Date(),
    })
    .where(eq(educationEntries.id, id))
    .returning();
  revalidateContent("education");

  if (!updated) {
    return NextResponse.json({ error: "Education entry not found" }, { status: 404 });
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
  await db.delete(educationEntries).where(eq(educationEntries.id, id));
  revalidateContent("education");
  return NextResponse.json({ success: true });
}
