import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { detectImageMime, processPublicImage } from "./image";

test("detectImageMime recognizes JPEG, PNG, GIF, and WebP and rejects SVG/text", async () => {
  const base = sharp({
    create: { width: 16, height: 16, channels: 4, background: { r: 18, g: 59, b: 44, alpha: 1 } },
  });

  assert.equal(detectImageMime(await base.clone().jpeg().toBuffer()), "image/jpeg");
  assert.equal(detectImageMime(await base.clone().png().toBuffer()), "image/png");
  assert.equal(detectImageMime(await base.clone().gif().toBuffer()), "image/gif");
  assert.equal(detectImageMime(await base.clone().webp().toBuffer()), "image/webp");

  assert.equal(detectImageMime(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>")), null);
  assert.equal(detectImageMime(Buffer.from("short")), null);
});

test("processPublicImage(avatar) crops to 256x256 WebP and strips EXIF", async () => {
  const input = await sharp({
    create: { width: 600, height: 400, channels: 3, background: { r: 18, g: 59, b: 44 } },
  })
    .jpeg()
    .withExif({ IFD0: { Make: "TestCamera", Copyright: "SecretLocation" } })
    .toBuffer();

  const out = await processPublicImage(input, "avatar");
  assert.equal(out.contentType, "image/webp");
  assert.equal(out.extension, "webp");

  const meta = await sharp(out.buffer).metadata();
  assert.equal(meta.format, "webp");
  assert.equal(meta.width, 256);
  assert.equal(meta.height, 256);
  assert.equal(meta.exif, undefined);
});

test("processPublicImage(media) caps width at 1920px without upscaling small images", async () => {
  const wide = await sharp({
    create: { width: 2400, height: 1200, channels: 3, background: { r: 246, g: 243, b: 232 } },
  })
    .jpeg()
    .toBuffer();

  const wideOut = await processPublicImage(wide, "media");
  const wideMeta = await sharp(wideOut.buffer).metadata();
  assert.equal(wideOut.contentType, "image/webp");
  assert.equal(wideMeta.width, 1920);
  assert.equal(wideMeta.height, 960);

  const small = await sharp({
    create: { width: 400, height: 300, channels: 4, background: { r: 183, g: 139, b: 69, alpha: 1 } },
  })
    .png()
    .toBuffer();

  const smallOut = await processPublicImage(small, "media");
  const smallMeta = await sharp(smallOut.buffer).metadata();
  assert.equal(smallOut.contentType, "image/webp");
  assert.equal(smallMeta.width, 400);
  assert.equal(smallMeta.height, 300);
});

test("processPublicImage(media) preserves animation for animated GIFs as WebP", async () => {
  // Two distinct 16x16 frames stacked vertically with raw.pageHeight=16.
  const frame1 = Buffer.alloc(16 * 16 * 4, 50);
  const frame2 = Buffer.alloc(16 * 16 * 4, 220);
  const animatedGif = await sharp(Buffer.concat([frame1, frame2]), {
    raw: { width: 16, height: 32, channels: 4, pageHeight: 16 },
  })
    .gif({ delay: [100, 100] })
    .toBuffer();

  assert.equal(detectImageMime(animatedGif), "image/gif");
  const out = await processPublicImage(animatedGif, "media");
  assert.equal(out.contentType, "image/webp");

  const meta = await sharp(out.buffer, { animated: true }).metadata();
  assert.equal(meta.pages, 2);
});

test("processPublicImage rejects non-image buffers", async () => {
  await assert.rejects(
    () => processPublicImage(Buffer.from("not an image at all"), "media"),
    /Unsupported or invalid image data/
  );
});
