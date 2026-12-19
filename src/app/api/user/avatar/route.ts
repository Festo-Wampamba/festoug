import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { withRetry } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { detectImageMime, processPublicImage } from "@/lib/image";
import {
  buildPublicMediaKey,
  deletePublicMedia,
  extractPublicMediaKey,
  uploadPublicMedia,
} from "@/lib/storage";
import { avatarUploadSchema } from "@/lib/validations";
import { revalidateContent } from "@/lib/content";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.user.accountStatus === "BANNED" || session.user.accountStatus === "SUSPENDED") {
      return NextResponse.json({ error: "Your account cannot be modified." }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const validation = avatarUploadSchema.safeParse({
      mimeType: file.type,
      sizeBytes: file.size,
    });

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // file.type is whatever the client claims; trust the bytes instead.
    const detectedType = detectImageMime(buffer);
    if (!detectedType || detectedType !== file.type) {
      return NextResponse.json({ error: "That file is not a valid image." }, { status: 400 });
    }

    const [existing] = await withRetry((db) =>
      db
        .select({ image: users.image })
        .from(users)
        .where(eq(users.id, session.user.id))
        .limit(1)
    );

    const processed = await processPublicImage(buffer, "avatar");
    const key = buildPublicMediaKey("avatar", {
      userId: session.user.id,
      ext: processed.extension,
    });
    const { url } = await uploadPublicMedia(
      key,
      processed.buffer,
      processed.contentType
    );

    await withRetry((db) =>
      db
        .update(users)
        .set({ image: url })
        .where(eq(users.id, session.user.id))
    );

    // Best-effort cleanup of the previous avatar if it lives in our Public Media bucket.
    const previousKey = extractPublicMediaKey(existing?.image);
    if (previousKey && previousKey !== key) {
      await deletePublicMedia(previousKey).catch((err) => {
        console.warn("[AVATAR_CLEANUP] Failed to delete previous avatar:", err);
      });
    }

    // Cached reviews carry the reviewer's photo.
    revalidateContent("reviews");

    return NextResponse.json({ imageUrl: url }, { status: 200 });
  } catch (error) {
    console.error("[AVATAR_UPLOAD]", error);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}
