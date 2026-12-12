import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import {
  buildPublicMediaKey,
  deletePublicMedia,
  extractPublicMediaKey,
  getPrivateAssetDownloadUrl,
  uploadPrivateAsset,
  uploadPublicMedia,
} from "./storage";

test("buildPublicMediaKey generates immutable avatar and dated upload keys with optional prefix", () => {
  const now = new Date("2026-12-12T10:00:00Z");

  assert.equal(
    buildPublicMediaKey("avatar", {
      userId: "user_123",
      ext: "webp",
      id: "abc-1",
      prefix: "",
    }),
    "avatars/user_123/abc-1.webp"
  );

  assert.equal(
    buildPublicMediaKey("upload", {
      ext: "webp",
      now,
      id: "xyz-9",
      prefix: "/dev/",
    }),
    "dev/uploads/2026/12/xyz-9.webp"
  );

  assert.throws(() =>
    buildPublicMediaKey("avatar", { userId: "../..", ext: "webp", prefix: "" })
  );
});

test("extractPublicMediaKey only extracts keys matching NEXT_PUBLIC_MEDIA_URL", () => {
  const base = "https://media.festoug.com";

  assert.equal(
    extractPublicMediaKey("https://media.festoug.com/avatars/u1/abc.webp", base),
    "avatars/u1/abc.webp"
  );
  assert.equal(
    extractPublicMediaKey("https://media.festoug.com/dev/avatars/u1/abc.webp", base),
    "dev/avatars/u1/abc.webp"
  );
  assert.equal(
    extractPublicMediaKey("https://res.cloudinary.com/demo/image/upload/x.png", base),
    null
  );
  assert.equal(
    extractPublicMediaKey("https://lh3.googleusercontent.com/a/photo", base),
    null
  );
  assert.equal(
    extractPublicMediaKey("https://media.festoug.com/avatars/../secret.txt", base),
    null
  );
  assert.equal(
    extractPublicMediaKey("https://media.festoug.com/avatars/%2e%2e/secret.txt", base),
    null
  );
  assert.equal(extractPublicMediaKey(null, base), null);
});

test("uploadPublicMedia and deletePublicMedia send expected S3 commands", async () => {
  const sent: unknown[] = [];
  const fakeClient = {
    send: async (cmd: unknown) => {
      sent.push(cmd);
      return {};
    },
  } as unknown as S3Client;

  const result = await uploadPublicMedia(
    "uploads/2026/12/test.webp",
    Buffer.from("webp-bytes"),
    "image/webp",
    {
      client: fakeClient,
      bucket: "lupora-festoug-media",
      baseUrl: "https://media.festoug.com",
    }
  );

  assert.equal(result.key, "uploads/2026/12/test.webp");
  assert.equal(result.url, "https://media.festoug.com/uploads/2026/12/test.webp");
  assert.equal(sent.length, 1);
  assert.ok(sent[0] instanceof PutObjectCommand);
  assert.equal(sent[0].input.Bucket, "lupora-festoug-media");
  assert.equal(sent[0].input.CacheControl, "public, max-age=31536000, immutable");

  await deletePublicMedia("avatars/u1/old.webp", {
    client: fakeClient,
    bucket: "lupora-festoug-media",
  });
  assert.equal(sent.length, 2);
  assert.ok(sent[1] instanceof DeleteObjectCommand);
  assert.equal(sent[1].input.Key, "avatars/u1/old.webp");
});

test("uploadPrivateAsset sets private cache headers and getPrivateAssetDownloadUrl presigns", async () => {
  const sent: unknown[] = [];
  const fakeClient = {
    send: async (cmd: unknown) => {
      sent.push(cmd);
      return {};
    },
  } as unknown as S3Client;

  await uploadPrivateAsset(
    "products/kit-v1.zip",
    Buffer.from("zip-bytes"),
    "application/zip",
    { client: fakeClient, bucket: "lupora-festoug-private" }
  );

  assert.ok(sent[0] instanceof PutObjectCommand);
  assert.equal(sent[0].input.Bucket, "lupora-festoug-private");
  assert.equal(sent[0].input.CacheControl, "private, no-store");

  const realSigningClient = new S3Client({
    endpoint: "https://s3.us-west-004.backblazeb2.com",
    region: "us-west-004",
    credentials: { accessKeyId: "test-key-id", secretAccessKey: "test-secret" },
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });

  const signed = await getPrivateAssetDownloadUrl("products/kit-v1.zip", {
    client: realSigningClient,
    bucket: "lupora-festoug-private",
    expiresInSeconds: 300,
    filename: 'festoug-"kit".zip',
  });

  const parsed = new URL(signed);
  assert.equal(parsed.hostname, "s3.us-west-004.backblazeb2.com");
  assert.equal(parsed.pathname, "/lupora-festoug-private/products/kit-v1.zip");
  assert.equal(parsed.searchParams.get("X-Amz-Expires"), "300");
  assert.match(
    parsed.searchParams.get("response-content-disposition") ?? "",
    /attachment; filename="festoug-_kit_\.zip"/
  );
});
