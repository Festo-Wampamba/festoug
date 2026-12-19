# Handoff: festoug.com VPS migration, steps 1–3 complete (as of 2026-12-12)

Paste this whole file into a fresh Claude Code session in `/home/festo/festoug`
to continue. Read `docs/vps-migration/PLAN.md` (the full plan) and
`infra/zitadel/SETUP.md` (the console runbook) before acting.

---

## 1. Project context

- **Repo:** `/home/festo/festoug` (GitHub `Festo-Wampamba/festoug`). Next.js 16.4
  App Router, Drizzle + Postgres, Better Auth today (to be replaced by Zitadel
  with a hand-written `openid-client` login, plan step 3).
- **Owner:** Festo. Lupora is Festo's company (`luporatech`).
- **Rules:** pnpm only (never npm/yarn). Secrets never pasted in chat or
  committed. Nothing destructive without Festo's confirmation. Free and
  self-hostable tools only. Stay inside the VPS 12 GB RAM budget. Never weaken
  security to fix a problem. The user clicks in consoles; Claude guides and
  verifies (Festo wants to learn Zitadel hands-on).
- **Environment quirks:**
  - A "Fact-Forcing Gate" hook blocks the first Bash command and the first
    edit of each file until you state: the request in one sentence and what
    the command does (Bash), or importers / affected API / data / the user's
    verbatim instruction (edits). State them, then retry.
  - The sandbox blocks raw DNS, Docker and localhost access: run `dig`,
    `docker`, and `curl localhost` with the sandbox disabled.
  - GitHub API / raw files: run curl with `allowed_domains` set to
    `api.github.com` or `raw.githubusercontent.com`.
  - `gh` and `git push` need the sandbox disabled (github.com:22 blocked).

## 2. Already finished before this stretch

- UI-overhaul PRs #48–#51 merged into main (review fixes: reviews cache
  invalidation, dashboard H1, 3-column grid cap, navbar split, `reviveDates`
  extracted with 4 tests, `pnpm test`).
- PR #52 merged: `docs/vps-migration/PLAN.md` (VPS + Zitadel plan, steps 0–7).

## 3. Plan step 1 — festoug.com DNS on Cloudflare — DONE

- Registrar stays **Porkbun** (renewals/purchases only). DNS is served by
  Cloudflare in Festo's **personal "festotech" Cloudflare account**. Lupora
  services (Zitadel, Umami) go in the **luporatech** company account.
- Nameservers: `clayton.ns.cloudflare.com`, `millie.ns.cloudflare.com`.
- Records: A `216.198.79.1` and `www` CNAME to Vercel, both **DNS only (grey
  cloud)** — proxying would break the per-IP rate limits (`x-real-ip`).
- SSL/TLS **Full (strict)**, minimum TLS 1.2, Always Use HTTPS on.
- **DNSSEC active:** DS `2371 13 2 519BE8BAC54F76545D59420073DF9F103AD06321AE7534F767A57990D6ABC7CF`
  at the .com registry (added at Porkbun → DNSSEC, dsData only, keyData empty).
  Key tag and digest were recomputed independently from Cloudflare's live
  DNSKEY (RFC 4034 App. B; SHA-256 of owner name + DNSKEY RDATA) and matched.
  1.1.1.1 and 8.8.8.8 return the `ad` flag. Algorithm 13 = ECDSA P-256/SHA-256
  (Cloudflare's key algorithm); digest type 2 = SHA-256.
- Email: no @festoug.com mailboxes exist. MX still points at Porkbun
  forwarding (`fwd1/fwd2.porkbun.com`) plus `v=spf1 include:_spf.porkbun.com ~all`;
  these do nothing and may be deleted in Cloudflare. If an address is wanted
  later: Cloudflare Email Routing (free). The site sends mail via Resend
  (falls back to `onboarding@resend.dev`), unaffected.
- Other domains later follow the same steps per domain.

## 4. Plan steps 2 & 3 — Local Zitadel + Hand-written OIDC + VPS readiness — DONE

### Branch and files (uncommitted, branch `feat/zitadel-local` from `origin/main` at 6b5573b)

| File | What |
|---|---|
| `infra/zitadel/docker-compose.yml` | Zitadel's official compose at tag **v4.20.8**, unchanged below a 3-line source header (Traefik, zitadel-api, zitadel-login (Login V2), postgres) |
| `infra/zitadel/docker-compose.mailpit.yml` | Mailpit `axllent/mailpit:v1.34.0`, `127.0.0.1:8025`, on network `zitadel` |
| `infra/zitadel/.env.example` | Upstream template with `<...>` placeholders for secrets, `ZITADEL_VERSION=v4.20.8`, `PROXY_HTTP_PUBLISHED_PORT=127.0.0.1:8080` |
| `infra/zitadel/.env` | Real secrets (masterkey, cookie secret, Postgres password), mode 600, **gitignored — never commit** |
| `infra/zitadel/README.md` | URLs, first run, day-to-day, reset, upgrade |
| `infra/zitadel/SETUP.md` | Console runbook, filled in as each item is done (repeat on the VPS in plan step 4) |
| `package.json` | `pnpm zitadel:up` / `pnpm zitadel:down` (compose with both files, `--project-directory infra/zitadel`) |
| `.gitignore` | `!infra/zitadel/.env.example` added |
| `docs/ui-overhaul/TRACKER.md` | 2026-12-02 entry for steps 1–2 |
| `docs/vps-migration/HANDOFF.md` | This file |

Also untracked and **not to be committed**: `.mcp.json` files (may hold
credentials), and home-folder dotfiles that appeared in the repo
(`.bashrc`, `.gitconfig`, `.zshrc`, `.profile`, `.idea`, …) — ask Festo.
`~/zitadel-local/` only holds a stray `.claude` folder (safe to delete).

### Running instance

- Console `http://localhost:8080/ui/console`, Login V2 `/ui/v2/login`,
  discovery `/.well-known/openid-configuration` (issuer `http://localhost:8080`,
  PKCE S256), Mailpit `http://localhost:8025`. All bound to 127.0.0.1.
- Compose project name `zitadel`; volumes kept across moves. ~260 MB RAM.

### Grilling decisions (all accepted by Festo)

Round 1 (infra): own folder `infra/zitadel`; commit only compose + example +
docs; official compose unchanged; v4.20.8 pinned (same tag on the VPS);
local domain `localhost` (`zitadel.localhost` resolves to `::1` first and
Traefik binds IPv4 only); new branch from main with a PR at the end; Festo
clicks, Claude verifies; runbook in `SETUP.md` (Terraform later, maybe);
Mailpit now; default `zitadel-admin` only until an own admin exists, then
deactivated.

Round 2 (orgs): `ZITADEL` org = instance admins only; `Lupora` org owns the
`festoug` project and holds festoug.com users, and is the **default org**;
`Acme (test customer)` practises the B2B pattern; Festo's festoug.com admin
is a separate user in `Lupora`, apart from the instance admin.

Round 3 (app): Web app, **CODE (client secret, Basic) + PKCE** — server-side
confidential client; RFC 9700 says confidential clients should authenticate
and still use PKCE; Zitadel's "PKCE recommended" badge targets browser/mobile
apps that cannot keep a secret. Zitadel verifies PKCE whenever the auth
request carries a code_challenge (to confirm in the end-to-end test). One app
per instance: local = localhost + development mode; VPS = staging + www, no
development mode. **No role = customer**: code checks only `admin`; "Only
authorized users can authenticate" stays off so new sign-ups can sign in; no
Action needed. Roles and user info in the ID token. No refresh tokens
(festoug keeps its own session).

### Verified state in Zitadel's database (2026-12-03)

| Item | State |
|---|---|
| `Festo` (ZITADEL org) | active, IAM_OWNER, TOTP ready (an unfinished U2F registration exists; harmless, can be deleted) |
| `zitadel-admin` | deactivated |
| `login-client` | active, IAM_LOGIN_CLIENT (used by Login V2 — keep) |
| Orgs | `ZITADEL`, `Lupora` (default), `Acme (test customer)` — all active |
| `festo.admin` (Lupora) | active, email verified (Gmail `+lupora` alias), password set; no TOTP yet |
| Project `festoug` (Lupora) | Return user roles during authentication **on**; Only authorized users **off**; Restricted to granted orgs **off** |
| Roles | `admin` (Admin), `customer` (Customer) |
| App `festoug-web` | Web, auth method Basic, code / authorization_code, redirect `http://localhost:3000/api/auth/callback`, post-logout `http://localhost:3000` (no trailing slash), dev mode on, roles + userinfo in ID token, Bearer access token, no refresh token |

## 5. Status & Next Steps (as of 2026-12-12)

- **Step 2 (Local Zitadel):** Done (orgs, project, app, roles, grants, login policy, Google/GitHub IdPs, Forest Luxe branding, Mailpit SMTP with `MP_SMTP_AUTH_ACCEPT_ANY=true` + `MP_SMTP_AUTH_ALLOW_INSECURE=true`, `EMAIL_VERIFICATION=true` on `zitadel-login`, `festoug-service` PAT + Lupora API test). Actions v2 deferred as optional.
- **Step 3 (Code on `feat/zitadel-local`):** Done & verified locally:
  - Hand-written Zitadel OIDC (`src/lib/oidc.ts`, `src/lib/session.ts`, `/api/auth/{login,callback,logout,session}`, `/api/health`) with `openid-client` v6, PKCE S256, `ZITADEL_ORG_ID` org scoping, AES-256-GCM tx cookie, SHA-256 hashed 30-day DB sessions, strict `email_verified`, and MFA-gated `ADMIN`. Better Auth removed completely.
  - Drizzle migrations `0001_trial_one_active_per_user.sql` and `0002_zitadel_auth.sql` applied on local `festoug-db` (production Neon untouched until Step 6).
  - VPS readiness: `output: "standalone"`, multi-stage `Dockerfile` + `.dockerignore`, `.github/workflows/docker.yml` (GHCR), `CLIENT_IP_HEADER` in `rate-limit.ts`, Umami script replacing `@vercel/analytics`, `vercel.json` removed.
  - Backblaze B2 storage (replacing Cloudinary): `src/lib/image.ts` (`sharp` on-upload WebP optimization, 256×256 attention-cropped avatars, 1920px media cap, animated WebP for GIFs, EXIF stripped), `src/lib/storage.ts` (`@aws-sdk/client-s3` + presigner with B2 checksum compatibility flags, immutable UUID keys, auto-cleanup of replaced avatars, Private Asset bucket helpers ready), `scripts/migrate-cloudinary-to-b2.ts` (`--dry-run` / `--apply`), `GLOSSARY.md`, `docs/adr/0001-backblaze-b2-media-storage.md`, and `infra/storage/SETUP.md`.
  - Verified live: `festo.admin` (TOTP MFA) → `/admin`, Sign out (deletes DB session + Zitadel session), customer self-registration + Mailpit verification → `/dashboard`, Backblaze B2 (`lupora-festoug-media`, `us-west-004`) + Cloudflare `https://media.festoug.com` (`200 image/webp`, `cf-cache-status: HIT`, `x-content-type-options: nosniff`, zero `x-bz-*` headers), `pnpm build`, `tsc --noEmit`, `eslint` (0 warnings), `pnpm test` (27/27), and local `docker build` + Alpine `sharp` WebP smoke test.
- **Next:** Start **Step 4** (deploy Zitadel at `zit.luporatech.com` with `EMAIL_VERIFICATION=true` + Umami at `stats.luporatech.com` on `luporatech-vps01`). Note open item: check Resend's domain allowance before Step 4 SMTP setup (and optional quick "Forgot password?" test in local Login V2).

## 6. Verification commands (run with the sandbox disabled)

```bash
# Stack health
docker compose --project-directory infra/zitadel -f infra/zitadel/docker-compose.yml -f infra/zitadel/docker-compose.mailpit.yml ps
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/.well-known/openid-configuration

# Zitadel projections (v4.20.8 table names)
Q() { docker exec zitadel-postgres-1 psql -U postgres -d zitadel -c "$1"; }
Q "select o.name, o.org_state, (o.id = i.default_org_id) as is_default from projections.orgs1 o, projections.instances i"
Q "select u.username, u.state, o.name org, h.is_email_verified from projections.users14 u join projections.users14_humans h on h.user_id=u.id join projections.orgs1 o on o.id=u.resource_owner"
Q "select u.username, m.roles from projections.instance_members4 m join projections.users14 u on u.id=m.user_id"
Q "select u.username, a.method_type, a.state from projections.user_auth_methods5 a join projections.users14 u on u.id=a.user_id"
Q "select name, project_role_assertion, project_role_check, has_project_check from projections.projects4"
Q "select role_key, display_name from projections.project_roles4"
Q "select a.name, c.auth_method_type, c.redirect_uris, c.post_logout_redirect_uris, c.is_dev_mode, c.id_token_role_assertion, c.id_token_userinfo_assertion from projections.apps7 a join projections.apps7_oidc_configs c on c.app_id=a.id"
Q "select o.name, g.granted_role_keys from projections.project_grants4 g join projections.orgs1 o on o.id=g.granted_org_id"
Q "select u.username, g.roles from projections.user_grants5 g join projections.users14 u on u.id=g.user_id"

# .env.local key names only (never values)
stat -c '%a' .env.local; grep -oE '^ZITADEL_[A-Z_]+=' .env.local
```

Codes: user state 1 = active, 2 = inactive. Auth method type 0 = Basic,
1 = Post, 2 = None (PKCE), 3 = Private key JWT. MFA method_type 1 = TOTP,
2 = U2F; MFA state 1 = not ready, 2 = ready.
