import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { users, bannedEmails } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { sendAccountBannedEmail } from "@/lib/email";
import { revalidateContent } from "@/lib/content";
import { deleteUserSessions } from "@/lib/session";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdmin();
    if (session instanceof NextResponse) return session;

    const { id } = await params;
    const body = await request.json();
    const { action, reason } = body;

    if (!["ACTIVE", "SUSPENDED", "BANNED"].includes(action)) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    // Get the target user first
    const [targetUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Don't allow banning admins
    if (targetUser.role === "ADMIN") {
      return NextResponse.json({ error: "Cannot modify admin accounts" }, { status: 403 });
    }

    // Neon HTTP driver does not support transactions — run sequential queries instead
    await db.update(users).set({ accountStatus: action }).where(eq(users.id, id));

    if (action === "BANNED") {
      // Revoke all active sessions immediately so the ban takes effect on the next request.
      await deleteUserSessions(id);
      const banReason = reason || "Terms of service violation";
      try {
        await db.insert(bannedEmails).values({
          email: targetUser.email.toLowerCase(),
          reason: banReason,
          bannedBy: session.user.id,
        });
      } catch (e) {
        // Ignore unique-constraint violation (email already in banned list)
        if (!(e instanceof Error && e.message.includes("unique"))) throw e;
      }
      // Fire-and-forget — don't block the response
      sendAccountBannedEmail(targetUser.email, targetUser.name, banReason).catch(
        (e) => console.error("[BAN_EMAIL_ERROR]", e)
      );
    }

    if (action === "ACTIVE") {
      await db.delete(bannedEmails).where(eq(bannedEmails.email, targetUser.email.toLowerCase()));
    }

    return NextResponse.json({ success: true, status: action });
  } catch (error) {
    console.error("[CUSTOMER_STATUS_ERROR]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdmin();
    if (session instanceof NextResponse) return session;

    const { id } = await params;

    const [targetUser] = await db
      .select({ id: users.id, role: users.role })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (targetUser.role === "ADMIN") {
      return NextResponse.json({ error: "Cannot delete admin accounts" }, { status: 403 });
    }

    await db.delete(users).where(eq(users.id, id));
    // Their reviews cascade-delete; drop them from the public cache too.
    revalidateContent("reviews");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[CUSTOMER_DELETE_ERROR]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
