# Production Polish Plan (Staging-First)

Agreed via `/grill-with-docs` (Q1–Q15, 2026-12-29). Vocabulary codified in `GLOSSARY.md`; visual system in `DESIGN.md`; login architecture in `docs/adr/0002-custom-login-ui-session-api.md`.

## Guiding Rules
- Zero placeholders anywhere on the live site: real clients, real case studies, real verified testimonials, real proof-backed skills only.
- Everything dynamic and manageable in `/admin`: Case Studies (with Aim + Client Impact + Status), Client Logos, Education, Work History, Skills & Proofs, Templates/Store (including `COMING_SOON`).
- 70/20/10 Pure Dark Mode (`#0A0A0B`) + warm ivory light mode (`#F6F2EA`) + ONE Emerald accent (`#145C43` light / `#29A87A` dark).
- Build and verify every phase on `https://staging.festoug.com` (`staging` branch) before promoting to `https://www.festoug.com` (`main`).

## Phases

### Phase 1 — Schema, Migrations, Content Queries & B2 Media Fix
1. Extend `project` with `status` (`SHIPPED | IN_PROGRESS | QUEUED`), `clientName`, `techStack[]`, `aim`, `impact`, `year`.
2. Extend `product` with `availability` (`AVAILABLE | COMING_SOON`) for upcoming Templates.
3. Add tables: `client_logo`, `education`, `work_experience`, `skill`, `skill_proof`, `skill_proof_link`.
4. Generate Drizzle migration `0003_cms_portfolio_resume.sql`.
5. Update `src/lib/content.ts` with cached reads + revalidation tags (`clients`, `education`, `experience`, `skills`).
6. Fix image URL helper (`src/lib/media-url.ts`) so both `https://media.festoug.com/...` B2 URLs and legacy `/images/...` paths render properly across `PortfolioGrid`, `/portfolio/[slug]`, and `/store`.

### Phase 2 — Admin CMS Upgrades & Real Data Seed
1. Upgrade `/admin/portfolio` + API routes with `status`, `clientName`, `techStack`, `aim`, `impact`, `year`.
2. Upgrade `/admin/products` + API routes with `availability` (`AVAILABLE | COMING_SOON`).
3. Add **Client Logos** tab & API (`/api/admin/clients`, `/admin/testimonials` tab or `/admin/clients`).
4. Add **`/admin/resume`** with 3 tabs (**Education**, **Work History**, **Skills & Proofs**) + API routes.
5. Create idempotent real-data seed script (`scripts/seed-production-content.ts`) purging demo projects, demo testimonials, fake `Client 1–6`, and fake `$5` template, and seeding Festo's real shipped case studies, 4 verified client logos, real education/work history, and updated proof-backed skills (Zitadel, Docker, Dokploy, Traefik, Cloudflare Zero Trust, Backblaze B2, Next.js 16, Postgres/Drizzle, Rust/Tauri, AI).

### Phase 3 — Editorial UI Overhaul (70/20/10, Pure Dark Mode, Zero Robotic Effects)
1. Swap fonts in `src/app/layout.tsx`: `Instrument Serif` (display) + `Inter` (paired with `"Helvetica Neue"` fallback) + `Geist Mono`.
2. Replace green-tinted dark mode & legacy tokens in `src/app/globals.css`; strip `.spotlight-card`, `edu-scan`, `work-float`, and boxed `.glass-panel` outer shell.
3. Build full-width editorial layout in `src/app/(main)/layout.tsx` + clean sticky `Navbar` + crisp obsidian `Footer`.
4. Redesign **Home** (`/`), **Work** (`/portfolio` with `SHIPPED` / `IN_PROGRESS` grid + compact `QUEUED` strip + `/portfolio/[slug]` rich Case Study page showing *What It Does*, *Aim*, *Client Impact*), **Resume** (`/resume` driven live from CMS DB), **Services** (`/services`), and **Templates** (`/store` + `/store/[slug]` with `COMING_SOON` support).

### Phase 4 — Forest Cabin Custom Login UI (Zitadel Session API v2)
1. Generate owned `/brand/login-cabin-backdrop.webp` (optimized from PNG via `sharp`).
2. Add server-side Zitadel Session API v2 client (`src/lib/zitadel-session.ts`) + `/api/auth/session-login`, `/api/auth/session-register`, `/api/auth/session-totp`, `/api/auth/session-forgot`.
3. Rebuild `/auth/signin` to faithfully match the Forest Cabin frosted-glass reference (Sign In / Sign Up underline tabs, `F>>` mark, mail icon, lock icon, **show/hide password eye toggle**, Forgot Password view, TOTP 2FA step, warm cream button, Google/GitHub triggers) with graceful fallback to `/api/auth/login` when `ZITADEL_LOGIN_PAT` isn't configured.

### Phase 5 — Verification, Staging Deploy & Production Promotion
1. Run `tsc --noEmit`, `pnpm test`, `eslint`, `pnpm build`.
2. Push to `staging`, apply migration `0003` + real-data seed on `festoug-staging-db`, deploy `festoug-staging` in Dokploy.
3. Verify light mode, pure dark mode, desktop/mobile responsiveness, admin CMS editing, B2 image rendering, and Login UI on `https://staging.festoug.com`.
4. Promote to `main` + `festoug-db` once verified (with Festo's sign-off on any live testimonials or queued jobs to add/tweak).
