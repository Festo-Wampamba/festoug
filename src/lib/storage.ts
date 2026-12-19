import { randomUUID } from "node:crypto";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Node's default Happy Eyeballs timeout (250ms) causes ETIMEDOUT against distant
// S3/B2 endpoints (e.g. East Africa -> us-west-004 at ~350-450ms RTT) when IPv6
// is unreachable. Raising it to 2000ms avoids spurious connection failures.
setDefaultAutoSelectFamilyAttemptTimeout(2000);

const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";
const PRIVATE_CACHE_CONTROL = "private, no-store";

let cachedPublicClient: S3Client | null = null;
let cachedPrivateClient: S3Client | null = null;

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required storage environment variable: ${name}`);
  }
  return value;
}

function createS3Client(accessKeyId: string, secretAccessKey: string): S3Client {
  const endpoint = requireEnv("STORAGE_ENDPOINT");
  const region = requireEnv("STORAGE_REGION");

  return new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId, secretAccessKey },
    // Backblaze B2 & third-party S3-compatible compatibility flags (AWS SDK >= 3.729).
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
}

function getPublicClient(): S3Client {
  if (!cachedPublicClient) {
    cachedPublicClient = createS3Client(
      requireEnv("STORAGE_ACCESS_KEY_ID"),
      requireEnv("STORAGE_SECRET_ACCESS_KEY")
    );
  }
  return cachedPublicClient;
}

function getPrivateClient(): S3Client {
  if (!cachedPrivateClient) {
    const accessKeyId =
      process.env.STORAGE_PRIVATE_ACCESS_KEY_ID?.trim() ||
      requireEnv("STORAGE_ACCESS_KEY_ID");
    const secretAccessKey =
      process.env.STORAGE_PRIVATE_SECRET_ACCESS_KEY?.trim() ||
      requireEnv("STORAGE_SECRET_ACCESS_KEY");
    cachedPrivateClient = createS3Client(accessKeyId, secretAccessKey);
  }
  return cachedPrivateClient;
}

export function normalizeKeyPrefix(raw?: string | null): string {
  if (!raw) return "";
  return raw.trim().replace(/^\/+|\/+$/g, "");
}

function sanitizeSegment(raw: string, label: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!clean) {
    throw new Error(`Invalid ${label} for storage key.`);
  }
  return clean;
}

/**
 * Build an immutable object key for Public Media:
 * - avatar: [prefix/]avatars/<userId>/<uuid>.<ext>
 * - upload: [prefix/]uploads/<YYYY>/<MM>/<uuid>.<ext>
 */
export function buildPublicMediaKey(
  kind: "avatar" | "upload",
  opts: {
    userId?: string;
    ext: string;
    now?: Date;
    id?: string;
    prefix?: string;
  }
): string {
  const ext = opts.ext.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!ext) {
    throw new Error("Invalid file extension for storage key.");
  }

  const id = sanitizeSegment(opts.id ?? randomUUID(), "id");
  const prefix = normalizeKeyPrefix(
    opts.prefix !== undefined ? opts.prefix : process.env.STORAGE_KEY_PREFIX
  );

  let path: string;
  if (kind === "avatar") {
    const userId = sanitizeSegment(opts.userId ?? "", "userId");
    path = `avatars/${userId}/${id}.${ext}`;
  } else {
    const now = opts.now ?? new Date();
    const year = String(now.getUTCFullYear());
    const month = String(now.getUTCMonth() + 1).padStart(2, "0");
    path = `uploads/${year}/${month}/${id}.${ext}`;
  }

  return prefix ? `${prefix}/${path}` : path;
}

export function getPublicMediaBaseUrl(override?: string): string {
  const raw = (override ?? process.env.NEXT_PUBLIC_MEDIA_URL)?.trim();
  if (!raw) {
    throw new Error(
      "Missing required storage environment variable: NEXT_PUBLIC_MEDIA_URL"
    );
  }
  // Validate URL format and remove trailing slashes.
  const parsed = new URL(raw);
  return `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`;
}

export function getPublicMediaUrl(key: string, baseUrlOverride?: string): string {
  const base = getPublicMediaBaseUrl(baseUrlOverride);
  const cleanKey = key.replace(/^\/+/, "");
  return `${base}/${cleanKey}`;
}

/**
 * Extract the object key from a URL ONLY if it belongs to our Public Media
 * base URL. Returns null for foreign URLs (OAuth avatars, legacy Cloudinary,
 * invalid URLs, or traversal attempts) so cleanup never touches unrelated hosts.
 */
export function extractPublicMediaKey(
  url: string | null | undefined,
  baseUrlOverride?: string
): string | null {
  if (!url) return null;

  // Reject raw dot-segment traversal before WHATWG URL normalizes `/../` away.
  if (/(^|\/)\.\.(\/|$)|%2e%2e/i.test(url)) return null;

  let baseRaw: string | undefined;
  try {
    baseRaw = getPublicMediaBaseUrl(baseUrlOverride);
  } catch {
    return null;
  }

  let parsedUrl: URL;
  let parsedBase: URL;
  try {
    parsedUrl = new URL(url);
    parsedBase = new URL(baseRaw);
  } catch {
    return null;
  }

  if (parsedUrl.origin !== parsedBase.origin) return null;

  const basePath = parsedBase.pathname.replace(/\/+$/, "");
  const expectedPrefix = `${basePath}/`;
  if (!parsedUrl.pathname.startsWith(expectedPrefix)) return null;

  const rawKey = parsedUrl.pathname.slice(expectedPrefix.length);
  if (!rawKey) return null;

  let decodedKey: string;
  try {
    decodedKey = decodeURIComponent(rawKey);
  } catch {
    return null;
  }

  const segments = decodedKey.split("/");
  if (segments.some((s) => !s || s === "." || s === "..")) {
    return null;
  }

  return decodedKey;
}

export async function uploadPublicMedia(
  key: string,
  body: Buffer,
  contentType: string,
  opts?: { client?: S3Client; bucket?: string; baseUrl?: string }
): Promise<{ key: string; url: string }> {
  const client = opts?.client ?? getPublicClient();
  const bucket = opts?.bucket ?? requireEnv("STORAGE_PUBLIC_BUCKET");
  const cleanKey = key.replace(/^\/+/, "");

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: cleanKey,
      Body: body,
      ContentType: contentType,
      CacheControl: IMMUTABLE_CACHE_CONTROL,
    })
  );

  return {
    key: cleanKey,
    url: getPublicMediaUrl(cleanKey, opts?.baseUrl),
  };
}

export async function deletePublicMedia(
  key: string,
  opts?: { client?: S3Client; bucket?: string }
): Promise<void> {
  const client = opts?.client ?? getPublicClient();
  const bucket = opts?.bucket ?? requireEnv("STORAGE_PUBLIC_BUCKET");
  const cleanKey = key.replace(/^\/+/, "");

  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: cleanKey,
    })
  );
}

export async function uploadPrivateAsset(
  key: string,
  body: Buffer,
  contentType: string,
  opts?: { client?: S3Client; bucket?: string }
): Promise<{ key: string }> {
  const client = opts?.client ?? getPrivateClient();
  const bucket = opts?.bucket ?? requireEnv("STORAGE_PRIVATE_BUCKET");
  const cleanKey = key.replace(/^\/+/, "");

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: cleanKey,
      Body: body,
      ContentType: contentType,
      CacheControl: PRIVATE_CACHE_CONTROL,
    })
  );

  return { key: cleanKey };
}

function sanitizeDownloadFilename(name: string): string {
  return name.replace(/["\\\r\n]/g, "_").trim() || "download";
}

export async function getPrivateAssetDownloadUrl(
  key: string,
  opts?: {
    expiresInSeconds?: number;
    filename?: string;
    client?: S3Client;
    bucket?: string;
  }
): Promise<string> {
  const client = opts?.client ?? getPrivateClient();
  const bucket = opts?.bucket ?? requireEnv("STORAGE_PRIVATE_BUCKET");
  const cleanKey = key.replace(/^\/+/, "");
  const expiresIn = Math.min(Math.max(opts?.expiresInSeconds ?? 300, 60), 3600);

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: cleanKey,
    ...(opts?.filename
      ? {
          ResponseContentDisposition: `attachment; filename="${sanitizeDownloadFilename(
            opts.filename
          )}"`,
        }
      : {}),
  });

  return getSignedUrl(client, command, { expiresIn });
}

export async function deletePrivateAsset(
  key: string,
  opts?: { client?: S3Client; bucket?: string }
): Promise<void> {
  const client = opts?.client ?? getPrivateClient();
  const bucket = opts?.bucket ?? requireEnv("STORAGE_PRIVATE_BUCKET");
  const cleanKey = key.replace(/^\/+/, "");

  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: cleanKey,
    })
  );
}
