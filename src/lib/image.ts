import sharp from "sharp";

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
] as const);

export type AllowedImageMime =
  | "image/jpeg"
  | "image/png"
  | "image/gif"
  | "image/webp";

export interface ProcessedImage {
  buffer: Buffer;
  contentType: "image/webp" | "image/gif";
  extension: "webp" | "gif";
}

// Cap decoded pixels (25 MP) to guard against decompression-bomb uploads.
const MAX_INPUT_PIXELS = 25_000_000;
const AVATAR_SIZE = 256;
const MEDIA_MAX_WIDTH = 1920;

/**
 * Detect image type from magic bytes. Returns the verified MIME type
 * or null if the file is not a recognized image. Prevents an uploader
 * from spoofing the Content-Type header (and excludes SVG).
 */
export function detectImageMime(buf: Buffer): AllowedImageMime | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  // GIF: 47 49 46 38 (7|9) 61
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return "image/gif";
  }
  // WebP: "RIFF" .... "WEBP"
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

/**
 * Optimize a Public Media image on upload:
 * - Verifies magic bytes before decoding.
 * - Auto-rotates from EXIF orientation and strips EXIF/GPS metadata.
 * - `avatar`: 256x256 attention-cropped WebP (q=82).
 * - `media`: max 1920px wide (no upscaling) WebP (q=82); animated GIFs convert
 *   to animated WebP with graceful fallback to the original GIF if conversion
 *   exceeds WebP canvas limits.
 */
export async function processPublicImage(
  input: Buffer,
  preset: "avatar" | "media"
): Promise<ProcessedImage> {
  const detected = detectImageMime(input);
  if (!detected) {
    throw new Error("Unsupported or invalid image data.");
  }

  if (preset === "avatar") {
    const buffer = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize(AVATAR_SIZE, AVATAR_SIZE, {
        fit: "cover",
        position: "attention",
      })
      .webp({ quality: 82 })
      .toBuffer();

    return { buffer, contentType: "image/webp", extension: "webp" };
  }

  if (detected === "image/gif") {
    try {
      const buffer = await sharp(input, {
        animated: true,
        limitInputPixels: MAX_INPUT_PIXELS,
      })
        .resize({ width: MEDIA_MAX_WIDTH, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();

      return { buffer, contentType: "image/webp", extension: "webp" };
    } catch {
      // Very long animated GIFs can exceed WebP's 16,383px stacked frame height.
      return { buffer: input, contentType: "image/gif", extension: "gif" };
    }
  }

  const buffer = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
    .rotate()
    .resize({ width: MEDIA_MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  return { buffer, contentType: "image/webp", extension: "webp" };
}
