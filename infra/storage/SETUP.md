# Backblaze B2 + Cloudflare (`media.festoug.com`) Setup Runbook

Reference architecture: [ADR-0001](../../docs/adr/0001-backblaze-b2-media-storage.md).
Goal: serve **Public Media** from Backblaze B2 behind Cloudflare (`https://media.festoug.com`) for **\$0 unlimited Bandwidth Alliance egress**, and keep a separate **Private Asset** bucket ready for presigned downloads — completely isolated from the VPS `restic` backup bucket.

---

## 1. Check existing B2 account quota

Backblaze B2's **10 GB always-free storage** is shared across all buckets in an account (including your VPS `restic` backups).

1. Sign in to Backblaze B2 → **Reports / Caps & Alerts**.
2. Note current storage used by `restic` so you know your headroom (overage beyond 10 GB is ~\$0.00695/GB/month).

---

## 2. Create the two buckets

B2 bucket names are globally unique across all Backblaze users, so prefix them (e.g. `lupora-festoug-*`).

### A. Public Media bucket (e.g. `lupora-festoug-media`)
1. **Buckets → Create a Bucket**
   - **Bucket Unique Name:** `lupora-festoug-media` *(or another unique name)*
   - **Files in Bucket are:** **Public**
   - **Default Encryption:** Disable (or Server-Side Encryption — fine for public files)
   - **Object Lock:** Disable
2. Click **Lifecycle Settings** on the new bucket → **Keep only the last version of the file** (so deleted avatars do not linger as hidden versions consuming quota).
3. Record from **Bucket Details**:
   - **Endpoint** → e.g. `https://s3.us-west-004.backblazeb2.com` (`STORAGE_ENDPOINT`)
   - **Region** → e.g. `us-west-004` (`STORAGE_REGION`)
   - **Friendly URL host** → e.g. `f004.backblazeb2.com` (shown on any uploaded file's Friendly URL: `https://f004.backblazeb2.com/file/<bucket>/...`).

### B. Private Asset bucket (e.g. `lupora-festoug-private`)
1. **Buckets → Create a Bucket**
   - **Bucket Unique Name:** `lupora-festoug-private`
   - **Files in Bucket are:** **Private**
   - **Object Lock:** Disable
2. **Lifecycle Settings** → **Keep only the last version of the file**.

---

## 3. Create bucket-scoped Application Keys (least privilege)

Never give `festoug-web` an **All Buckets** key so it can never read or modify your `restic` backup bucket.

1. **App Keys → Add a New Application Key**
   - **Name of Key:** `festoug-media-rw`
   - **Allow access to Bucket(s):** `lupora-festoug-media` *(single bucket only)*
   - **Type of Access:** **Read and Write**
   - Leave File Name Prefix / Duration blank.
2. Copy `keyID` → `STORAGE_ACCESS_KEY_ID` and `applicationKey` → `STORAGE_SECRET_ACCESS_KEY` directly into `.env.local` (and Infisical for staging/prod). Backblaze shows `applicationKey` once.
3. *(Optional now, or when wiring Private Asset uploads)* Repeat for `festoug-private-rw` scoped solely to `lupora-festoug-private` → `STORAGE_PRIVATE_ACCESS_KEY_ID` / `STORAGE_PRIVATE_SECRET_ACCESS_KEY`.

---

## 4. Cloudflare `media.festoug.com` (Free Plan — \$0 Egress)

In Cloudflare → **festotech** account → **`festoug.com`** zone:

### A. DNS Record
- **Type:** `CNAME`
- **Name:** `media`
- **Target:** `f00X.backblazeb2.com` *(exact Friendly URL host from step 2A — NOT `s3.<region>.backblazeb2.com`)*
- **Proxy status:** **Proxied (orange cloud)** *(required for Bandwidth Alliance \$0 egress)*

### B. Rewrite URL Transform Rule
**Rules → Overview / Transform Rules → Rewrite URL → Create rule:**
- **Rule name:** `Rewrite media.festoug.com to B2 public bucket`
- **When incoming requests match:** Custom filter expression:
  `(http.host eq "media.festoug.com")`
- **Path:** Rewrite to → **Dynamic**:
  `concat("/file/lupora-festoug-media", http.request.uri.path)`
  *(replace `lupora-festoug-media` with your exact public bucket name)*
- **Query:** Preserve

### C. Modify Response Header Transform Rule
**Rules → Transform Rules → Modify Response Header → Create rule:**
- **Rule name:** `Harden media.festoug.com headers`
- **When:** `(http.host eq "media.festoug.com")`
- **Set static:** `X-Content-Type-Options` = `nosniff`
- **Remove:** `x-bz-content-sha1`, `x-bz-file-id`, `x-bz-file-name`, `x-bz-info-src_last_modified_millis`, `x-bz-server-side-encryption`, `x-bz-upload-timestamp`

### D. Cache Rule
**Caching → Cache Rules → Create rule:**
- **Rule name:** `Cache media.festoug.com immutable`
- **When:** `(http.host eq "media.festoug.com")`
- **Cache eligibility:** Eligible for cache
- **Edge TTL:** Use cache-control header if present, bypass cache if not
- **Browser TTL:** Respect origin

---

## 5. Local verification

1. Add the storage env vars from `.env.local.example` to `.env.local` with `STORAGE_KEY_PREFIX=dev` so local test uploads stay cleanly separated under `dev/`.
2. Start `pnpm dev`, upload an image in Admin (`/admin`) or Profile Avatar (`/dashboard/settings`), and verify the returned URL starts with `https://media.festoug.com/dev/...`.
3. Verify Cloudflare caching & stripped headers (run twice — second request should show `cf-cache-status: HIT`):
   ```bash
   curl -sI "https://media.festoug.com/dev/..." | grep -iE '^(http/|content-type|cache-control|cf-cache-status|x-content-type-options|x-bz-)'
   ```
   Expected: `200`, `content-type: image/webp`, `cache-control: public, max-age=31536000, immutable`, `x-content-type-options: nosniff`, `cf-cache-status: HIT`, and **no** `x-bz-*` lines.

---

## 6. Migrating existing Cloudinary URLs (before Step 6 cutover)

On the restored `festoug-db` (with `STORAGE_KEY_PREFIX=` blank in production/staging):

```bash
# 1. Inspect every res.cloudinary.com URL found across users, testimonials, projects, products, blog_posts
pnpm exec tsx scripts/migrate-cloudinary-to-b2.ts

# 2. Download, optimize with sharp, upload to B2 (idempotent keys), and rewrite DB URLs
pnpm exec tsx scripts/migrate-cloudinary-to-b2.ts --apply
```

Once verified, remove the legacy `res.cloudinary.com` entry from `next.config.ts`.
