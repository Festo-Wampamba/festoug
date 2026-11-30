import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidateContent } from "@/lib/content";

export async function DELETE() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Admins cannot self-delete via this endpoint
    if (session.user.role === "ADMIN") {
      return NextResponse.json({ error: "Admin accounts cannot be self-deleted" }, { status: 403 });
    }

    await db.delete(users).where(eq(users.id, session.user.id));
    // Their reviews cascade-delete; drop them from the public cache too.
    revalidateContent("reviews");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE_ACCOUNT_ERROR]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
