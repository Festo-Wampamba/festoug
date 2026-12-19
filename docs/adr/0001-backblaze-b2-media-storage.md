---
status: accepted
---

# Backblaze B2 with Cloudflare proxy and on-upload Sharp processing for media storage

Replace Cloudinary with Backblaze B2 S3-compatible object storage, fronted by Cloudflare at `https://media.festoug.com` and paired with server-side `sharp` image optimization on upload. Storage is split into two buckets — a **Public Media** bucket (portfolio images, blog imagery, product thumbnails/screenshots, avatars) and a **Private Asset** bucket (paid digital product downloads and client deliverables, served via short-lived presigned S3 URLs) — accessed through dedicated bucket-scoped B2 application keys isolated from the VPS `restic` backup bucket.

## Considered Options

- **Keep Cloudinary:** Continues to handle transforms automatically, but ties media URLs and billing/quotas to a third-party SaaS outside the self-hostable / low-cost Lupora stack.
- **Cloudflare R2:** Offers native custom domains and 10 GB/mo free with zero egress, but adds another storage provider whereas Backblaze B2 is already in use for VPS backups.
- **Backblaze B2 + Cloudflare Bandwidth Alliance (chosen):** 10 GB always-free storage (shared per B2 account with `restic` backups; ~\$0.007/GB/mo overage), \$0 unlimited egress through Cloudflare's Bandwidth Alliance, and standard S3 API (`@aws-sdk/client-s3`) so migrating later to R2 or self-hosted MinIO/Garage is purely an environment-variable swap while keeping `media.festoug.com` URLs intact.

## Consequences

- **No on-the-fly CDN transforms:** Upload routes process images in Node with `sharp` before writing to B2 (256×256 WebP smart-cropped avatars; max 1920px-wide WebP content images; animated WebP for GIFs; EXIF/GPS metadata stripped). `sharp` native binaries must be present in the `node:22-alpine` Docker image.
- **Immutable keys + edge caching:** Objects use immutable UUID keys (`avatars/<userId>/<uuid>.webp`, `uploads/<yyyy>/<mm>/<uuid>.webp`) so Cloudflare can safely cache `media.festoug.com` for one year (`immutable`). Replacing a user avatar triggers best-effort deletion of the previous avatar object; admin-uploaded Public Media remains immutable so inline blog images never break.
- **S3 compatibility flags:** `@aws-sdk/client-s3` must set `requestChecksumCalculation: "WHEN_REQUIRED"`, `responseChecksumValidation: "WHEN_REQUIRED"`, and `forcePathStyle: true` for Backblaze B2 compatibility.
- **Shared B2 free quota:** The 10 GB free allowance is shared across all buckets in the B2 account, including VPS `restic` backups, so total account usage should be monitored.
- **Migration before cutover:** Existing `res.cloudinary.com` URLs in Postgres are mirrored to B2 and rewritten via a one-off script before the Step 6 production cutover.
