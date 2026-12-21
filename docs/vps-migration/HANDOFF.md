# Handoff: festoug.com VPS migration — LIVE on `luporatech-vps01` (as of 2026-12-22)

Production cutover (Steps 1–6) is complete and verified end-to-end. Read
`docs/vps-migration/PLAN.md`, `infra/zitadel/SETUP.md`, and
`infra/storage/SETUP.md` for full design history.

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

## 5. Status & Verified Production State (as of 2026-12-22)

- **Steps 1–3 (Cloudflare DNS/DNSSEC, Local Zitadel, OIDC + Backblaze B2 + Docker):** Merged via PR #56 (`897d0d4`) and PR #57 (`f1183d8`).
- **Step 4 (Zitadel & Umami on `luporatech-vps01`):**
  - **Zitadel v4.20.8** (`/opt/lupora/zitadel`, `https://zit.luporatech.com`): `zitadel-api` (1g), `zitadel-login` (512m, `EMAIL_VERIFICATION=true`), `zitadel-db` (postgres:17-alpine, 512m, internal-only). Routed via `/etc/dokploy/traefik/dynamic/zitadel.yml` (`h2c`, `crowdsec-bouncer`, `lupora-aop@file`, existing 15-year `*.luporatech.com` Origin CA cert). `/ui/console` gated by Cloudflare Access (`Festo Only`).
  - Configured & verified in `zitadel-db`: `Admin` (`IAM_OWNER`, TOTP ready, login org `404163106596519939`), `zitadel-admin` deactivated, `Lupora` org (`404179038593089539`, default), `festo.admin` (`admin` role on `festoug`, TOTP ready), app `festoug-web` (`404198551602659331`, Web / CODE Basic, dev mode OFF), Forest Luxe branding, instance/org login & lockout policies, and **Resend SMTP** (`Resend FestoUG`, `smtp.resend.com:587`, TLS ON, `noreply@festoug.com`, test email verified).
  - **Umami v3.5.1** (`/opt/lupora/umami`, `https://stats.luporatech.com`): `umami` (512m, `TRACKER_SCRIPT_NAME=pulse.js`, `CLIENT_IP_HEADER=cf-connecting-ip`) + `umami-db` (postgres:17-alpine, 512m, internal-only). Routed via `/etc/dokploy/traefik/dynamic/umami.yml` (`crowdsec-bouncer`, `lupora-aop@file`), dashboard behind Cloudflare Access (`Festo Only`) with public Bypass on `/pulse.js` and `/api/send`. Default password changed; `FestoUG` (`www.festoug.com`, Website ID `fe85ddcc-8492-4d51-9df4-c6d002f01c2f`) live and counting real visitors with GeoIP.
- **Steps 5–6 (`festoug.com` live on `luporatech-vps01`):**
  - **App stack** (`/opt/lupora/festoug`, `ghcr.io/festo-wampamba/festoug:latest`): `festoug-web` (1g) + `festoug-db` (postgres:17-alpine, 512m, internal-only). Routed via `/etc/dokploy/traefik/dynamic/festoug.yml` + `tls-festoug.yml` (15-year Cloudflare Origin CA cert + per-hostname AOP client cert for `www.festoug.com` & `staging.festoug.com` + `crowdsec-bouncer`). Apex `festoug.com/*` → `301` → `https://www.festoug.com/*` via Cloudflare Redirect Rule.
  - **Data & media migration:** Full production Neon Postgres dump restored into VPS `festoug-db` with Drizzle migrations `0001` & `0002` applied (exact 1:1 counts: 6 users, 6 projects, 1 product, 11 blog posts, 5 testimonials, 4 services, 2 inquiries). All 5 legacy `res.cloudinary.com` images migrated to WebP in Backblaze B2 (`lupora-festoug-media`, `https://media.festoug.com/migrated/...webp`, `remaining_cloudinary = 0`, legacy Cloudinary host removed from `next.config.ts` in PR #57).
  - **Ops & resource footprint:** All 7 new containers total **~615 MiB RAM** (4.8 GiB available RAM, 125 GiB free disk). Daily 09:00 EAT cron (`/opt/lupora/festoug/run-trial-cron.sh`) verified firing on schedule (`2026-12-21T06:00:02Z HTTP 200`). Nightly `lupora-db-dumps.sh` verified dumping `festoug-db` (17K), `zitadel-db` (128K), and `umami-db` (9.0K) cleanly into `/var/backups/lupora-restic-staging/databases` (12/12 DB containers OK). Direct-IP AOP negative controls verified blocked (`AOP_BLOCKED_OK`) on `www.festoug.com`, `zit.luporatech.com`, and `stats.luporatech.com`.
- **Step 7 (Quiet-week clean-up, awaiting Festo's confirmation):**
  - Re-baseline `lupora-aop-watch.sh` for `festoug.yml:2`, `umami.yml:1`, `zitadel.yml:4`; store `/opt/lupora/umami/.env` & Umami admin password in Infisical.
  - After a quiet week: disable/delete Vercel project & Neon Launch plan, turn on Cloudflare HSTS, optionally add Uptime Kuma/UptimeRobot monitors for `zit.luporatech.com` & `stats.luporatech.com`, delete temporary `festoug-aop-upload` Cloudflare token & local scratch DB dump.
  - Post-migration UX backlog: add show/hide password eye icon to Login V2; optionally configure Google/GitHub IdPs in `Lupora`.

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
