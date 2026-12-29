import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { revalidateContent } from "@/lib/content";
import { db } from "@/lib/db";
import { clientLogos } from "@/lib/db/schema";
import { clientLogoSchema } from "@/lib/validations";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
  const body = await req.json();
  const result = clientLogoSchema.partial().safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", details: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(clientLogos)
    .set({
      ...result.data,
      ...(result.data.websiteUrl !== undefined ? { websiteUrl: result.data.websiteUrl || null } : {}),
      ...(result.data.wordmark !== undefined ? { wordmark: result.data.wordmark || null } : {}),
    })
    .where(eq(clientLogos.id, id))
    .returning();
  revalidateContent("clients");

  if (!updated) {
    return NextResponse.json({ error: "Client logo not found" }, { status: 404 });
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
  await db.delete(clientLogos).where(eq(clientLogos.id, id));
  revalidateContent("clients");
  return NextResponse.json({ success: true });
}
