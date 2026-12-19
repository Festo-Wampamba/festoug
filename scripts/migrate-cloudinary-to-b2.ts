/**
 * One-off migration script: copies existing res.cloudinary.com Public Media URLs
 * referenced in Postgres into Backblaze B2 and rewrites the DB columns.
 *
 * Usage:
 *   pnpm exec tsx scripts/migrate-cloudinary-to-b2.ts            # dry-run (default, read-only)
 *   pnpm exec tsx scripts/migrate-cloudinary-to-b2.ts --apply    # upload to B2 and update DB
 *
 * Env required for --apply: DATABASE_URL, STORAGE_ENDPOINT, STORAGE_REGION,
 * STORAGE_ACCESS_KEY_ID, STORAGE_SECRET_ACCESS_KEY, STORAGE_PUBLIC_BUCKET,
 * NEXT_PUBLIC_MEDIA_URL (optional: STORAGE_KEY_PREFIX).
 */

import { createHash } from "node:crypto";
import { config as loadEnv } from "dotenv";
import { eq } from "drizzle-orm";
import { db } from "../src/lib/db";
import {
  blogPosts,
  products,
  projects,
  testimonials,
  users,
} from "../src/lib/db/schema";
import { processPublicImage } from "../src/lib/image";
import { normalizeKeyPrefix, uploadPublicMedia } from "../src/lib/storage";

if (!process.env.DATABASE_URL) {
  loadEnv({ path: ".env.local" });
}

const CLOUDINARY_URL_REGEX =
  /https:\/\/res\.cloudinary\.com\/[^\s"'<>)]+/g;

function isCloudinaryUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com";
  } catch {
    return false;
  }
}

function deterministicMigrationKey(
  sourceUrl: string,
  preset: "avatar" | "media",
  ext: string
): string {
  const digest = createHash("sha256")
    .update(`${preset}:${sourceUrl}`)
    .digest("hex")
    .slice(0, 16);
  const prefix = normalizeKeyPrefix(process.env.STORAGE_KEY_PREFIX);
  const path = `migrated/${preset}/${digest}.${ext}`;
  return prefix ? `${prefix}/${path}` : path;
}

async function main() {
  const apply = process.argv.includes("--apply");
  console.log(
    apply
      ? "Mode: APPLY (will download from Cloudinary, upload to B2, and rewrite DB)"
      : "Mode: DRY-RUN (read-only; pass --apply to execute)"
  );

  const [userRows, testimonialRows, projectRows, productRows, postRows] =
    await Promise.all([
      db.select({ id: users.id, image: users.image }).from(users),
      db
        .select({ id: testimonials.id, avatar: testimonials.avatar })
        .from(testimonials),
      db.select({ id: projects.id, image: projects.image }).from(projects),
      db
        .select({
          id: products.id,
          thumbnailUrl: products.thumbnailUrl,
          screenshots: products.screenshots,
        })
        .from(products),
      db
        .select({
          id: blogPosts.id,
          coverImage: blogPosts.coverImage,
          content: blogPosts.content,
        })
        .from(blogPosts),
    ]);

  // Map<"preset|url", newUrl>
  const targets = new Map<string, { url: string; preset: "avatar" | "media" }>();
  const register = (url: string, preset: "avatar" | "media") => {
    targets.set(`${preset}|${url}`, { url, preset });
  };

  for (const r of userRows) {
    if (isCloudinaryUrl(r.image)) register(r.image, "avatar");
  }
  for (const r of testimonialRows) {
    if (isCloudinaryUrl(r.avatar)) register(r.avatar, "avatar");
  }
  for (const r of projectRows) {
    if (isCloudinaryUrl(r.image)) register(r.image, "media");
  }
  for (const r of productRows) {
    if (isCloudinaryUrl(r.thumbnailUrl)) register(r.thumbnailUrl, "media");
    for (const shot of r.screenshots ?? []) {
      if (isCloudinaryUrl(shot)) register(shot, "media");
    }
  }
  for (const r of postRows) {
    if (isCloudinaryUrl(r.coverImage)) register(r.coverImage, "media");
    if (r.content) {
      for (const match of r.content.matchAll(CLOUDINARY_URL_REGEX)) {
        if (isCloudinaryUrl(match[0])) register(match[0], "media");
      }
    }
  }

  console.log(`Found ${targets.size} unique Cloudinary URL(s) across 5 tables.`);
  if (targets.size === 0) {
    process.exit(0);
  }

  for (const { url, preset } of targets.values()) {
    console.log(`  [${preset}] ${url}`);
  }

  if (!apply) {
    console.log("Dry-run complete. Re-run with --apply to migrate.");
    process.exit(0);
  }

  const rewritten = new Map<string, string>();

  for (const [mapKey, { url, preset }] of targets.entries()) {
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const processed = await processPublicImage(buf, preset);
    const objectKey = deterministicMigrationKey(url, preset, processed.extension);
    const { url: nextUrl } = await uploadPublicMedia(
      objectKey,
      processed.buffer,
      processed.contentType
    );
    rewritten.set(mapKey, nextUrl);
    console.log(`  Uploaded -> ${nextUrl}`);
  }

  const resolve = (url: string, preset: "avatar" | "media") =>
    rewritten.get(`${preset}|${url}`) ?? url;

  let updatedRows = 0;

  for (const r of userRows) {
    if (isCloudinaryUrl(r.image)) {
      await db
        .update(users)
        .set({ image: resolve(r.image, "avatar") })
        .where(eq(users.id, r.id));
      updatedRows++;
    }
  }

  for (const r of testimonialRows) {
    if (isCloudinaryUrl(r.avatar)) {
      await db
        .update(testimonials)
        .set({ avatar: resolve(r.avatar, "avatar") })
        .where(eq(testimonials.id, r.id));
      updatedRows++;
    }
  }

  for (const r of projectRows) {
    if (isCloudinaryUrl(r.image)) {
      await db
        .update(projects)
        .set({ image: resolve(r.image, "media") })
        .where(eq(projects.id, r.id));
      updatedRows++;
    }
  }

  for (const r of productRows) {
    const nextThumb = isCloudinaryUrl(r.thumbnailUrl)
      ? resolve(r.thumbnailUrl, "media")
      : r.thumbnailUrl;
    const nextShots = (r.screenshots ?? []).map((s) =>
      isCloudinaryUrl(s) ? resolve(s, "media") : s
    );
    const changed =
      nextThumb !== r.thumbnailUrl ||
      nextShots.some((s, i) => s !== r.screenshots[i]);
    if (changed) {
      await db
        .update(products)
        .set({ thumbnailUrl: nextThumb, screenshots: nextShots })
        .where(eq(products.id, r.id));
      updatedRows++;
    }
  }

  for (const r of postRows) {
    const nextCover = isCloudinaryUrl(r.coverImage)
      ? resolve(r.coverImage, "media")
      : r.coverImage;
    const nextContent = r.content
      ? r.content.replace(CLOUDINARY_URL_REGEX, (m) =>
          isCloudinaryUrl(m) ? resolve(m, "media") : m
        )
      : r.content;
    if (nextCover !== r.coverImage || nextContent !== r.content) {
      await db
        .update(blogPosts)
        .set({ coverImage: nextCover, content: nextContent })
        .where(eq(blogPosts.id, r.id));
      updatedRows++;
    }
  }

  console.log(`Migration complete: ${updatedRows} row(s) updated.`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
