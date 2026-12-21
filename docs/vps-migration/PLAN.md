# festoug.com: move to luporatech-vps01 with Zitadel login

Status: **LIVE on `luporatech-vps01` (Steps 0–6 complete, verified 2026-12-22; Step 7 quiet-week clean-up pending Festo's sign-off).** Written 25 Nov 2026, updated 22 Dec 2026 with final verified production state. Sources: the Lupora runbooks (July 22 main runbook, Addendum A of
Aug 8, the Phases 3–4 addendum, the Nov 21–25 session report), the ZITADEL
v4 docs, this codebase, and live `free -h` / `docker stats` output from the
server.

Every server step follows the runbooks' standing rules: free and
self-hostable tools only, stay inside the 12 GB RAM budget, never weaken
security to fix a problem, nothing destructive without Festo's confirmation,
secrets never pasted in chat.

## Decisions

| Topic | Decision |
| --- | --- |
| Login | **Zitadel is the only login**, and festoug.com's side is **written by hand** (no auth framework). Better Auth is removed completely |
| Learning | Zitadel is learned hands-on first (local instance on the laptop), so the next Lupora projects use it for login, user management and organisations |
| When | The switch to Zitadel happens with the move to the VPS |
| Zitadel host | `zit.luporatech.com` (one level deep, so Cloudflare's free certificate covers it) |
| Staging | `staging.festoug.com`, behind Cloudflare Access |
| Main address | **`www.festoug.com`**, as today. `festoug.com` redirects to it (checked 26 Nov: Vercel answers 308 to www) |
| Databases | One Postgres per app: `festoug-db`, `zitadel-db` (plus `umami-db` for analytics) |
| Media & assets | **Backblaze B2** (S3-compatible) replacing Cloudinary — two buckets (**Public Media** served via Cloudflare at `https://media.festoug.com` for \$0 Bandwidth Alliance egress, and **Private Asset** bucket for presigned downloads), with on-upload `sharp` WebP optimization + EXIF stripping. See `docs/adr/0001-backblaze-b2-media-storage.md` |
| Visitor tracking | Umami, self-hosted at `stats.luporatech.com`, shared by every Lupora site |
| Availability | As much uptime as one server allows (see "Availability"). Real high availability needs a second server and is a later decision |
| Existing users | Already told they will create new accounts after the switch |
| festoug.com DNS | Registrar stays Porkbun. Nameservers move to Cloudflare, because the server only accepts traffic that comes through Cloudflare |

## The hand-written login

### Pieces

"Hand-written" means our own routes, session and user handling. The OIDC
protocol work (discovery, PKCE, exchanging the code, checking the ID token's
signature, issuer, audience, expiry and nonce, refresh, logout URL) goes
through **`openid-client`**, a small certified OIDC library. Writing token
checks ourselves would be the riskiest code in the app.

| File | Job |
| --- | --- |
| `src/lib/oidc.ts` | Reads Zitadel's discovery document once, builds the login URL, exchanges the code |
| `src/lib/session.ts` | Creates, reads and deletes sessions; the session cookie |
| `src/app/api/auth/login/route.ts` | New random `state`, `nonce` and PKCE verifier in a short-lived cookie (10 min), then a redirect to Zitadel |
| `src/app/api/auth/callback/route.ts` | Checks `state`, exchanges the code, requires `email_verified`, finds or creates the user, starts a session |
| `src/app/api/auth/logout/route.ts` | `POST` only: deletes the session, then sends the browser to Zitadel's end-session URL so Zitadel signs out too |
| `src/lib/auth.ts` | `auth()` and `requireAdmin()` read our session. **Same return shape as today, so the 39 server files that call them don't change** |
| `src/proxy.ts` | Uses `session.ts` instead of `auth.api.getSession` |
| `SessionProvider` + `useSession()` | Root layout passes the signed-in user to the client; replaces `auth-client` in the 12 client files |

### Session rules

- Cookie `__Host-festoug_session`: HttpOnly, Secure, SameSite=Lax, Path=/.
  It holds a long random token.
- The `session` table stores only a **SHA-256 hash** of the token, so a
  database leak doesn't hand out live sessions.
- 30-day lifetime, extended when used. Logout and bans delete the rows, so
  they take effect on the next request.
- Pages never call Zitadel. Signed-in users keep working if Zitadel is down;
  only new sign-ins wait for it.

### Users and roles

- New column `user.zitadel_id` (Zitadel's `sub`, unique). The callback
  matches on it first.
- No match: link to an existing row by email, **only when Zitadel says the
  email is verified**, so nobody can claim another person's orders by
  registering their address. Still no match: create a new row.
- **Roles live in Zitadel** (project roles `admin` and `customer`). They are
  read from the ID token's `urn:zitadel:iam:org:project:roles` claim (turn
  on "assert roles on authentication") and copied into `user.role` at each
  sign-in. `requireAdmin()` keeps reading `user.role`. Festo gets `admin` in
  the Zitadel console.
- Bans stay in the app for now (`account_status`, plus deleting sessions)
  because they act at once. Later the admin "ban" button can also deactivate
  the user in Zitadel through its API with a service user, which is a good
  exercise in Zitadel's API.

### Removed

- Packages `better-auth` and `@better-auth/infra`; `src/lib/better-auth.ts`
  and `src/lib/auth-client.ts`; the `/api/auth/[...all]` handler.
- Pages `signin`, `signup`, `verify-email`, `forgot-password` and
  `reset-password` under `src/app/(main)/auth/`. One small sign-in page
  remains, with a "Continue" button that goes to `/api/auth/login`.
- The OTP, verification and password-reset emails in `src/lib/email.ts`
  (Zitadel sends these now). Order and contact emails stay.
- "Change password" in the dashboard is replaced by "Forgot password?" on
  Zitadel's login page, and MFA set-up at sign-in when the login policy asks
  for it. **To verify on the local Zitadel:** both work in Login V2 without
  the console, so the console can stay behind Cloudflare Access.
- Tables: `account` and `verification` are dropped. `session` is reshaped
  (hashed token). Done in one Drizzle migration.

## Order of work

| Step | What | Rollback |
| --- | --- | --- |
| 0 | Merge PRs #48 → #49 → #50 → #51 | Revert the merge |
| 1 | festoug.com nameservers to Cloudflare, **still pointing at Vercel** | Set Porkbun's nameservers back |
| 2 | Zitadel on the laptop: learn it, and develop against it | Nothing to undo |
| 3 | Code branch: hand-written login, Dockerfile, client IP, cron, Umami, migrations | Not merged until step 6 |
| 4 | Zitadel and Umami on the VPS | Remove the projects; nothing depends on them yet |
| 5 | festoug.com on the VPS at `staging.festoug.com`, full test | Remove the project |
| 6 | Switch: data move, merge, DNS to the VPS | DNS back to Vercel (loses data written after the switch, so decide within hours) |
| 7 | Clean-up after a quiet week | — |

Steps 1 and 2 can run at the same time. Step 3 needs step 2.

## Step 1: festoug.com DNS to Cloudflare (registrar stays Porkbun)

1. Add `festoug.com` to Cloudflare (free plan). Cloudflare copies the
   existing records. Check them against Porkbun's list one by one:
   - MX records
   - TXT records for Resend (SPF, DKIM, DMARC) and any site verification
   - the Vercel A/CNAME records for `festoug.com` and `www`
2. Set the Vercel records to **DNS only** (grey cloud) for now. Nothing
   changes for visitors yet.
3. If DNSSEC is on at Porkbun, turn it off first. Leaving it on during a
   nameserver change takes the domain offline.
4. At Porkbun, replace the nameservers with the two Cloudflare gives.
5. When the zone is Active: Full (Strict), minimum TLS 1.2, Always Use HTTPS
   (Addendum A Stage 2). Turn DNSSEC back on from Cloudflare.
6. Check that email still arrives and Resend still shows the domain as
   verified. If festoug.com uses Porkbun's email forwarding, check it still
   works with outside nameservers.

## Step 2: learn Zitadel on the laptop

Run Zitadel locally with Docker Compose: Zitadel, Login V2 and Postgres, as
in the ZITADEL docs' self-hosting guide, with the same pinned v4 tag as
production. It's the playground for learning and the identity server the
step 3 code is developed against. Nothing on the VPS is touched.

Learning checklist. Each item is something to do in the console, not just
read about:

1. **The model:** instance → organisations → projects → applications;
   users belong to an organisation.
2. **Organisations:** create `Lupora`. Then create a second, `Acme (test
   customer)`, to see the B2B pattern: one organisation per customer, with
   its own users, domain and login rules.
3. **Projects and apps:** project `festoug`, a Web app (code flow + PKCE),
   redirect URIs for localhost, staging and www, post-logout URIs.
4. **Roles and grants:** project roles `admin` and `customer`. Grant
   `admin` to yourself; grant the project to the Acme org (project grants).
   Turn on "assert roles on authentication" and decode an ID token to see
   the roles claim.
5. **Users:** human users (self-registered and created by hand), machine
   users (service accounts) with a PAT, and locking, deactivating and
   deleting users.
6. **Login policy:** self-registration, email verification, password rules,
   lockout after failed attempts, MFA (TOTP) and passkeys, forcing MFA for
   admins.
7. **Identity providers:** Google and GitHub, set once and offered to every
   app.
8. **Branding:** Lupora/festoug colours and logo on the login pages,
   per organisation.
9. **SMTP:** emails out of a local mail catcher first, then Resend.
10. **Actions v2:** a webhook when a user signs up, the hook for "do
    something in the app when Zitadel changes".
11. **API:** call the user API with the machine user's token (list users,
    deactivate one). This is the base for the later ban sync.
12. **Audit:** the events view, to see who did what and when.

Done when the step 3 code signs in, signs out, links a verified email and
reads the admin role, all against the local instance.

## Step 3: code (one branch; not merged until step 6)

- **Hand-written login** as described above.
- **Dockerfile + `output: "standalone"`.** Small image, non-root user,
  container port **3000** (Addendum A Stage 0: confirm the port, never
  assume it), `.next/cache` writable for the phase 2 data cache, and a
  `HEALTHCHECK`.
- **Build in GitHub Actions, not on the server.** The workflow builds the
  image and pushes it to GitHub's container registry (GHCR); Dokploy pulls
  it. `next build` uses 2–3 GB for minutes, the likely cause of today's
  1.6 GB of swap, and a build on the server competes with every live app.
  The image holds no secrets; they are set at runtime.
- **Client IP.** Every request arrives through Cloudflare, so the visitor's
  address is in `CF-Connecting-IP`. `lib/rate-limit.ts` reads `X-Real-IP`
  first, which would be a Cloudflare edge address, so unrelated visitors
  would share rate-limit buckets and get false 429s. Read the header named by
  one env var (`CLIENT_IP_HEADER`, default `x-real-ip`). Safe only because
  the origin accepts Cloudflare traffic alone (firewall + AOP).
- **Cron.** Replace `vercel.json`'s 09:00 trial reminder with a Dokploy
  Schedule that calls `/api/cron/trial-reminder` with `CRON_SECRET`.
- **Analytics.** Replace `@vercel/analytics` in `src/app/layout.tsx` with
  the Umami script.
- **Media storage (Backblaze B2).** Remove `cloudinary`; replace with
  `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` + `sharp` in
  `src/lib/storage.ts` and `src/lib/image.ts`. Wire `/api/upload` and
  `/api/user/avatar` to immutable UUID keys served via `https://media.festoug.com`,
  auto-delete replaced avatars, keep Private Asset bucket helpers ready, and
  ship `scripts/migrate-cloudinary-to-b2.ts` for copying existing Neon
  Cloudinary URLs before Step 6.
- **Migrations.** Commit the missing migration for `trial_one_active_per_user`,
  then the auth migration (`zitadel_id`, reshaped `session`, dropped
  `account` and `verification`). Use `db:migrate`, not `db:push`, from now
  on.
- **Address.** `NEXT_PUBLIC_APP_URL=https://www.festoug.com` in production
  (it already feeds `metadataBase`, emails and the Lemon Squeezy redirect),
  `https://staging.festoug.com` on staging.

## Step 4: Zitadel and Umami on the VPS

### Zitadel (Dokploy project `lupora-identity`)

- Three services:
  - `zitadel` (API and console, port 8080), memory limit 1 GB
  - `zitadel-login` (Login V2, port 3000, base path `/ui/v2/login`, **set `EMAIL_VERIFICATION=true`** so self-registration sends and enforces email verification before completing OIDC login), 512 MB
  - `zitadel-db` (Postgres 17; ZITADEL supports 14–18), 512 MB, internal
    network only, no published port
- **Routing (hand-written Traefik file).** ZITADEL needs HTTP/2 to the
  backend: `url: "h2c://zitadel:8080"` with `passHostHeader: true`, and
  `/ui/v2/login` routed to `http://zitadel-login:3000`. Dokploy's domain
  dialog can't set `h2c`, so write
  `/etc/dokploy/traefik/dynamic/zitadel.yml` by hand over SSH:
  - same pattern as beszel and infisical: Dokploy never regenerates
    hand-written files
  - attach `crowdsec-bouncer` and the AOP opt-in (`lupora-aop@file`), with a
    per-hostname leaf for `zit.luporatech.com` minted on the laptop
  - full-file heredoc, then cat it back to verify
- **Settings:**
  - `ZITADEL_EXTERNALDOMAIN=zit.luporatech.com`
  - `ZITADEL_EXTERNALPORT=443`
  - `ZITADEL_EXTERNALSECURE=true`
  - `ZITADEL_TLS_ENABLED=false` (Traefik terminates TLS)
- **Master key:** exactly 32 characters, and it can't be changed after the
  first start. Store it in Infisical **and** offline: losing it makes the
  encrypted data unrecoverable. It will be Infisical's first real secret.
- **Login app token:** service-user PAT with the `IAM_LOGIN_CLIENT` role,
  mounted as a file (`ZITADEL_SERVICE_USER_TOKEN_FILE`).
- **Cloudflare:** HTTP/2 and gRPC on for the luporatech.com zone. Watch free
  managed WAF rules 100001 and 100004, which ZITADEL's docs say can trigger.
- **To test:** CrowdSec AppSec against ZITADEL's gRPC/connect traffic, the
  same open question the runbook has for Dokploy's WebSockets.
- **Console:** `/ui/console` behind Cloudflare Access (Festo Only). End
  users only see the login pages. Festo's Zitadel admin account also uses a
  passkey or TOTP.
- **Set-up:** repeat the laptop configuration (organisation, project, app,
  roles, login policy, Google/GitHub, branding) with production redirect
  URIs: `https://www.festoug.com/api/auth/callback` and the staging
  equivalent.
- **SMTP:** Resend. **To check:** Resend's free plan may allow one verified
  domain only. If festoug.com already uses it, send Zitadel's emails from
  festoug.com or use another free SMTP option.
- **Backups and monitoring:** `lupora-db-dumps.sh` finds `zitadel-db` on its
  own; confirm it, run one restore test, add Kuma and UptimeRobot monitors.
- **Upgrades:** pin an exact v4 image tag, never `:latest` (the Infisical
  Trivy lesson).

### Umami (Dokploy project `lupora-analytics`)

- `umami` (512 MB) and `umami-db` (Postgres 17, 512 MB, internal only) at
  `stats.luporatech.com`, through a Dokploy domain plus the
  Stage 5 hardening.
- One Umami serves every Lupora site; each site is a "website" in its
  dashboard.
- Cookieless, so no consent banner is needed for it.
- Public paths: only the tracking script and `/api/send`. The dashboard
  sits behind Cloudflare Access (Festo Only) with a bypass for those two
  paths.
- Rename the script with `TRACKER_SCRIPT_NAME`, so common ad-blocker lists
  don't drop it.
- Also free: GoAccess (already on the server) reads Traefik's logs and sees
  every request, including bots; Cloudflare's dashboard shows edge traffic.
  Umami shows people.

## Step 5: festoug.com on the VPS, staging first (Addendum A Stages 0–8)

**Stage 0, answers on paper**

| Question | Answer |
| --- | --- |
| Cloudflare zone | festoug.com (after step 1) |
| Mixed origin? | During the switch, yes (Vercel + VPS), so **per-hostname AOP** |
| Container port | 3000 (Next.js standalone) |
| Own sessions / Bearer tokens? | Cookie sessions (hand-written). No basicAuth (main runbook 6.4) |
| Database | Postgres, client data (accounts, orders, licences). Dedicated instance |

**Stage 1, isolation and limits:** Dokploy project `festoug`:
- `festoug-web`: image from GHCR, memory limit 1 GB, 1 replica (see
  "Availability"), health check on, update order **start-first**
- `festoug-db`: Postgres 17, memory limit 512 MB, Dokploy-created, internal
  network only, no published port
- Secrets (DB password, session secret, Zitadel client ID and secret,
  `CRON_SECRET`, API keys) go into Infisical.

**Stage 2:** zone baseline (done in step 1).

**Stage 3, AOP:** mint per-hostname leaves on the laptop for
`www.festoug.com` and `staging.festoug.com`; upload to Cloudflare before
routing traffic. `festoug.com` needs none: its redirect happens at
Cloudflare and never reaches the server.

**Stage 4, domain in Dokploy:** `staging.festoug.com`, port 3000, HTTPS on.
Go straight to Stage 5.

**Stage 5, harden the generated router:** add `options: lupora-aop@file`
and the `crowdsec-bouncer` middleware, run `lupora-aop-watch.sh` and
re-baseline. Any later domain save in Dokploy strips these lines.

**Stage 6:** `ufw-docker` reconcile if anything new is published (nothing
should be).

**Stage 7, backups and monitoring:** confirm `festoug-db` shows up in the
next `lupora-db-dumps.sh` run, run one restore test, add Kuma and keep
UptimeRobot.

**Stage 8, verify and record:** positive control (site through Cloudflare),
negative control (a request without the client cert is rejected), register
entry.

**Staging test (behind Cloudflare Access, Festo Only):**
- restore a copy of the Neon data into `festoug-db`
- sign up on Zitadel with Festo's email: the old row is linked, the
  `admin` role arrives and the admin pages open
- sign up with a new email: a fresh customer row
- sign out ends the Zitadel session too; a banned user is thrown out on the
  next request
- store checkout in Lemon Squeezy test mode; the webhook reaches the VPS
- admin save clears the content cache; the trial reminder Schedule runs
- Umami counts the visit
- deploy a new image while a script hits the site: no failed requests
  (start-first works)

## Step 6: the switch

1. Announce a short maintenance window and freeze admin writes.
2. Turn off Vercel's Git auto-deploy, so Vercel keeps the last Better Auth
   build as the rollback.
3. `pg_dump --no-owner --no-acl` from Neon, restore into `festoug-db`,
   compare row counts for every table, run `db:migrate`.
4. Merge the step 3 branch to `main`; Actions builds the image, Dokploy
   deploys it.
5. Add `www.festoug.com` in Dokploy, then redo Stage 5 for its router.
6. In Cloudflare:
   - `www` → the VPS, Proxied (orange cloud)
   - `festoug.com` → Proxied, plus a free **Redirect Rule**: `festoug.com/*`
     → `https://www.festoug.com/$1`, 301, keeping the query string. That's
     today's behaviour, so search rankings don't move
7. Check the Lemon Squeezy webhook (same domain, so the URL shouldn't
   change).
8. Watch logs, Kuma, Umami and CrowdSec for an hour.

Rollback: point DNS back at Vercel/Neon. Anything written on the VPS after
the switch is lost.

## Step 7: clean-up after a quiet week

- Delete the Vercel project and the Neon database (Festo confirms first).
- Remove the staging Access app if staging is no longer needed (or keep
  staging for future releases).
- Turn on HSTS in Cloudflare (no preload at first).

## Availability

One server can't be highly available: if luporatech-vps01 or its data
centre goes down, everything on it goes down. Honest options:

**Now (free, on one server):**
- Health checks and automatic restarts for every new service.
- **Start-first deploys:** the new container must be healthy before the old
  one stops, so deploys cause no downtime. This needs memory headroom for a
  second copy during the deploy.
- **Builds off the server** (GitHub Actions), so a build can't starve live
  apps.
- Memory limits on every new service. The existing apps mostly have none
  (`waybeyondtoursandtravel` uses ~970 MB unchecked); capping them is a
  separate task but protects everything.
- Signed-in users don't depend on Zitadel per request (see "Session
  rules"), so a Zitadel restart only delays new sign-ins.
- Off-site backups (restic → B2, already running) with a restore test, so
  the recovery time is known, not guessed.
- Monitoring from outside (UptimeRobot) and inside (Kuma), with alerts.
- Apply the server's pending security updates (the login banner shows 4).
  Do **not** run the offered 26.04 release upgrade as part of this work.

**Why festoug-web stays at 1 replica:** the phase 2 data cache lives in
each container's `.next/cache`. With 2 replicas, an admin edit would clear
only one of them and visitors would see old content half the time. More
replicas need a shared cache handler (for example Redis) first.

**Later, real high availability (costs money):** a second VPS in another
location, a Postgres replica there, and failover in front (Cloudflare Load
Balancing is paid). Worth it only when downtime starts costing more than
the second server.

## Memory budget

From the server on 25 Nov: 11.7 GB total, 5.7 GB used, **6.0 GB
available**, swap 1.6 of 4 GB in use.

| Service | Limit | Likely real use |
| --- | --- | --- |
| festoug-web | 1 GB | 150–400 MB (twice that during a start-first deploy) |
| festoug-db | 512 MB | ~40 MB |
| zitadel | 1 GB | ~300–500 MB |
| zitadel-login | 512 MB | ~100–150 MB |
| zitadel-db | 512 MB | ~50 MB |
| umami | 512 MB | ~150–250 MB |
| umami-db | 512 MB | ~40 MB |
| **Total** | **4.5 GB of limits** | **~0.9–1.5 GB** |

Leaves about 4.5 GB available, more once builds move off the server.

## Open items & post-migration clean-up (Step 7)

1. ~~Resend's domain allowance, before choosing Zitadel's email sender~~ — **Resolved (2026-12-20):** root `festoug.com` verified in Resend (`festoug2` workspace); Zitadel SMTP (`Resend FestoUG`, `smtp.resend.com:587`, TLS ON, `noreply@festoug.com`) tested and active, and `festoug-web` configured with `RESEND_FROM_EMAIL=FestoUG <noreply@festoug.com>`.
2. Re-baseline `/usr/local/bin/lupora-aop-watch.sh` for the 3 new hardened Traefik files (`festoug.yml:2`, `umami.yml:1`, `zitadel.yml:4`) and save `/opt/lupora/umami/.env` + Umami admin password in Infisical.
3. After a quiet week (with Festo's confirmation): downgrade/delete the Neon project and Vercel deployment, enable Cloudflare HSTS, optionally swap Resend API key to a `Sending access`-only key scoped to `festoug.com`, and delete local scratch DB dumps.
4. Post-migration UX backlog: add a show/hide password eye icon toggle to Login V2, and optionally wire Google + GitHub Identity Providers in `Lupora → Settings → Identity Providers` (`https://zit.luporatech.com/idps/callback`).
