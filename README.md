<div align="center">

<img src="public/brand/brand-banner-dark.png" alt="FESTOUG — Software built around your business" width="100%" />

# FESTOUG

**Software built around your business · Full-Stack Portfolio, Digital Storefront & Services Platform**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45-C5F74F?logo=drizzle&logoColor=black)](https://orm.drizzle.team/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Zitadel](https://img.shields.io/badge/Auth-Zitadel_OIDC-5469D4)](https://zitadel.com/)
[![License](https://img.shields.io/badge/License-Apache_2.0-D22128?logo=apache&logoColor=white)](LICENSE)

A production full-stack platform combining a developer portfolio, dynamic resume and proof-backed skills system, digital product storefront, AI assistant, and full admin CMS.

[Live Site](https://www.festoug.com) · [Report Bug](https://github.com/Festo-Wampamba/festoug/issues) · [Request Feature](https://github.com/Festo-Wampamba/festoug/issues)

</div>

---

## Features

### Portfolio, Case Studies & Presence
- **Editorial 70/20/10 Design System** — Warm ivory light mode (`#F6F2EA`) and pure obsidian dark mode (`#0A0A0B`) with one emerald accent (`#145C43` / `#29A87A`), Clear Liquid Glass surfaces, the monochrome **Sculpted Blade `F`** brand mark, `Instrument Serif` display typography paired with `Inter` / `Helvetica Neue` and `Geist Mono`.
- **Home & Sidebar Layout** — Signature left profile card on Home, compact contact bar on inner pages, floating pill navigation with a `"More"` menu (Blog & Store), 2-column Case Studies grid, and a Production Stack band.
- **Work & Case Studies (`/portfolio`)** — Dynamic projects with `SHIPPED`, `IN_PROGRESS`, and `QUEUED` statuses, client names, tech stacks, cover images, and rich detail pages covering *What it does*, *Aim*, and *Client impact*.
- **Verified Client Logos** — CMS-managed transparent brand marks that stay monochrome at rest and smoothly reveal their original brand colors on hover in both light and dark modes.
- **Dynamic Resume & Proof-Backed Skills (`/resume`)** — Education entries, work history, and engineering capabilities linked directly to real project proofs instead of arbitrary percentage bars.
- **Testimonials (`/testimonials`)** — Real, curated client endorsements managed from the CMS.
- **Blog (`/blog`)** — Database-driven articles authored with Tiptap rich text, syntax-highlighted code blocks, and server-side pagination.
- **Services & Client Intake (`/services`, `/get-started`, `/contact`)** — Inquiry-driven services showcase, project scoping form, and server-side EmailJS contact workflow with rate limiting.
- **AI Assistant (`FestoAI`)** — Streaming assistant powered by the Vercel AI SDK and OpenRouter, with a compact `44px` auto-tucking launcher on mobile so content stays unobstructed while scrolling.
- **PWA Support** — Web app manifest (`src/app/manifest.ts`), SVG/PNG icons, and theme-matched metadata.

### Digital Storefront & Customer Portal
- **Templates & Products (`/store`)** — Digital products and starter kits supporting `AVAILABLE` and `COMING_SOON` states, rich Tiptap descriptions, thumbnails, and screenshots.
- **LemonSqueezy Checkout & Fulfillment** — Hosted checkout flow, HMAC-verified webhooks, automatic license key delivery, annual maintenance plans, and store product sync.
- **Customer Dashboard (`/dashboard`)** — Order history, license keys, product reviews, subscriptions, notifications, and profile/avatar management.

### Admin CMS (`/admin`)
- **Portfolio & Client Logos** — Manage case studies (`SHIPPED` / `IN_PROGRESS` / `QUEUED`), aim/impact copy, cover uploads, and client logo marks.
- **Resume & Skills** — Dedicated CMS with tabs for **Education**, **Work History**, and **Skills & Proofs**.
- **Products, Orders, Licenses & LS Sync** — Full storefront lifecycle management.
- **Blog, Testimonials, Reviews, Customers & Inquiries** — Rich-text authoring, moderation, ban management, and inquiry payment logs.

### Auth, Storage & Platform
- **Zitadel OIDC + Custom Native Sign-In UI** — Hand-written `openid-client` v6 (Authorization Code + PKCE S256) with AES-256-GCM encrypted transaction cookies and SHA-256 hashed 30-day PostgreSQL sessions. When `ZITADEL_LOGIN_PAT` is configured, `/auth/signin` renders a custom Clear Liquid Glass Sign In / Sign Up / Forgot Password / TOTP 2FA interface backed directly by Zitadel's Session API v2 (accepting email or username, with show/hide password toggle and fail-closed `ZITADEL_PROJECT_ID` admin grant checks).
- **RBAC Enforcement** — `ADMIN` and `CUSTOMER` roles enforced at both `src/proxy.ts` and server data-access helpers (`requireAdmin()` / `auth()`). `ADMIN` privileges require MFA verification.
- **Backblaze B2 Media Storage** — S3-compatible uploads (`@aws-sdk/client-s3`) with on-upload `sharp` WebP processing, EXIF stripping, immutable UUID keys for public media served via a CDN custom domain, and presigned URLs for private downloads.
- **Tagged Server Caching** — Cached content reads (`src/lib/content.ts`) invalidated immediately across admin and review mutations.
- **Observability & Analytics** — Optional self-hosted Umami script injection (runtime env vars supported) and `GET /api/health` readiness endpoint.
- **Containerized CI/CD** — Multi-stage standalone `Dockerfile`, GitHub Actions quality checks (ESLint, TypeScript, Next.js build, CodeQL), unit test suite (`node --test`), and automated GHCR image builds for `main` and `staging`.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | [Next.js 16.4](https://nextjs.org/) (App Router, Turbopack, standalone output) |
| **UI & Styling** | [React 19](https://react.dev/), [Tailwind CSS v4](https://tailwindcss.com/), [Base UI](https://base-ui.com/), [Lucide](https://lucide.dev/), [Motion](https://motion.dev/) |
| **Language** | [TypeScript 6](https://typescriptlang.org/) (strict mode) |
| **Rich Text** | [Tiptap v3](https://tiptap.dev/) + `lowlight` + `sanitize-html` |
| **Database** | [PostgreSQL 17](https://www.postgresql.org/) + [Drizzle ORM 0.45](https://orm.drizzle.team/) (25 tables, migrations `0000`–`0003`) |
| **Authentication** | [Zitadel](https://zitadel.com/) (OIDC PKCE S256 via `openid-client` v6 + Session API v2 + TOTP MFA) |
| **Object Storage** | [Backblaze B2](https://www.backblaze.com/cloud-storage) (S3-compatible) + [sharp](https://sharp.pixelplumbing.com/) |
| **Payments** | [LemonSqueezy](https://www.lemonsqueezy.com/) (checkout, webhooks, product sync) |
| **Email** | [Resend](https://resend.com/) (transactional) & [EmailJS](https://www.emailjs.com/) (contact form Server Action) |
| **AI Assistant** | [Vercel AI SDK](https://sdk.vercel.ai/) + [OpenRouter](https://openrouter.ai/) |
| **Analytics** | [Umami](https://umami.is/) (optional, self-hosted) |
| **Package Manager** | [pnpm](https://pnpm.io/) |
| **Containers & CI** | Docker (multi-stage Alpine), GitHub Actions, GHCR, CodeQL |

---

## Project Structure

```text
festoug/
├── drizzle/migrations/         # SQL migrations (0000_init through 0003_cms_portfolio_resume)
├── infra/
│   ├── storage/                # Object storage setup guide
│   └── zitadel/                # Local Zitadel v4 + Mailpit Docker Compose setup
├── public/
│   ├── brand/                  # Sculpted Blade F marks, lockups, app icons & OG assets
│   └── images/                 # Project covers, client logos & avatars
├── scripts/                    # Maintenance & idempotent content seed scripts
├── src/
│   ├── app/
│   │   ├── (main)/             # Public routes: home, portfolio, resume, services, blog, store, dashboard, trial
│   │   ├── admin/              # Protected CMS (portfolio, clients, resume, blog, products, orders, etc.)
│   │   ├── api/                # API routes (auth, admin CRUD, chat, checkout, webhooks, upload, health, cron)
│   │   ├── auth/signin/        # Custom Liquid Glass sign-in / sign-up / TOTP page
│   │   ├── layout.tsx          # Root layout, fonts, theme & Umami integration
│   │   └── manifest.ts         # PWA manifest
│   ├── components/
│   │   ├── admin/              # CMS forms and managers
│   │   ├── auth/               # Auth card UI
│   │   ├── brand/              # BrandMark & BrandLockup React components
│   │   ├── chat/               # FestoAI floating widget & scroll-tuck behavior
│   │   ├── layout/             # Sidebar, navbar, More menu & footer
│   │   ├── marketing/          # Case studies grid, client logos, skills proofs & testimonials
│   │   └── ui/                 # Shared UI primitives & theme toggle
│   ├── lib/                    # Auth/OIDC, Zitadel Session API, storage, image, email, cache, rate limit, Drizzle DB
│   └── proxy.ts                # Next.js 16 RBAC route guard
├── Dockerfile                  # Multi-stage standalone production image
└── package.json
```

---

## Getting Started

### Prerequisites

- **Node.js** >= 22
- **pnpm** >= 11
- **Docker** (for local PostgreSQL and optional local Zitadel + Mailpit)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Festo-Wampamba/festoug.git
cd festoug

# 2. Install dependencies
pnpm install

# 3. Configure environment variables
cp .env.local.example .env.local
# Fill in required values (see Environment Variables below)

# 4. Start local PostgreSQL & apply migrations
pnpm docker:up
pnpm db:migrate

# 5. (Optional) Start local Zitadel + Mailpit for end-to-end auth testing
pnpm zitadel:up

# 6. Start the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Environment Variables

See [`.env.local.example`](.env.local.example) for the complete template. Key groups:

| Variable | Description | Required |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `ZITADEL_ISSUER` | Zitadel issuer URL (e.g. `http://localhost:8080`) | Yes |
| `ZITADEL_CLIENT_ID` | OIDC client ID | Yes |
| `ZITADEL_CLIENT_SECRET` | OIDC client secret | Yes |
| `ZITADEL_ORG_ID` | Organization ID scoping logins | Yes |
| `ZITADEL_PROJECT_ID` | Project ID scoping `admin` grant checks (fails closed if unset) | For direct admin login |
| `ZITADEL_LOGIN_PAT` | Scoped service-user token enabling native Session API v2 sign-in | Optional (falls back to OIDC redirect) |
| `SESSION_SECRET` | Secret encrypting short-lived OIDC/MFA cookies (`openssl rand -base64 32`) | Yes |
| `NEXT_PUBLIC_APP_URL` | Canonical application origin | Yes |
| `CLIENT_IP_HEADER` | Trusted client IP header for rate limits (`x-real-ip` default, `cf-connecting-ip` behind Cloudflare) | Optional |
| `STORAGE_ENDPOINT`, `STORAGE_REGION`, `STORAGE_PUBLIC_BUCKET`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`, `NEXT_PUBLIC_MEDIA_URL` | S3-compatible Backblaze B2 media storage (`STORAGE_PRIVATE_BUCKET` & `STORAGE_KEY_PREFIX` optional) | For uploads |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `ADMIN_NOTIFICATION_EMAIL` | Transactional emails via Resend | Optional |
| `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_USER_ID`, `EMAILJS_PRIVATE_KEY` | Contact form Server Action | Optional |
| `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_WEBHOOK_SECRET`, `LS_VARIANT_BASIC_ANNUAL`, `LS_VARIANT_PRO_ANNUAL` | Store checkout, webhooks & annual plans | Optional |
| `OPENROUTER_API_KEY` | Streaming `FestoAI` assistant | Optional |
| `CRON_SECRET` | Bearer token guarding `/api/cron/trial-reminder` | Optional |
| `UMAMI_SCRIPT_URL`, `UMAMI_WEBSITE_ID` *(or `NEXT_PUBLIC_UMAMI_*`)* | Self-hosted Umami analytics | Optional |

---

## Available Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start development server with Turbopack |
| `pnpm build` | Build production bundle (standalone) |
| `pnpm start` | Start production server |
| `pnpm exec eslint . --max-warnings=50` | Run ESLint (matches CI) |
| `pnpm exec tsc --noEmit` | Run TypeScript typecheck |
| `pnpm test` | Run unit tests (`node --test` via `tsx`) |
| `pnpm db:generate` | Generate Drizzle SQL migrations |
| `pnpm db:migrate` | Apply migrations to PostgreSQL |
| `pnpm db:push` | Push schema directly (local dev only) |
| `pnpm db:studio` | Open Drizzle Studio |
| `pnpm db:seed` | Seed base data |
| `pnpm docker:up` / `pnpm docker:down` | Start / stop local PostgreSQL |
| `pnpm zitadel:up` / `pnpm zitadel:down` | Start / stop local Zitadel + Mailpit |

---

## Deployment & CI/CD

- **Pull requests & pushes** run ESLint, TypeScript typecheck, Next.js build, and CodeQL analysis.
- **Docker images** build automatically via GitHub Actions on `main` (`:latest`) and `staging` (`:staging`) and publish to GHCR as a non-root multi-stage standalone container exposing `GET /api/health`.
- **Self-hosted runtime:** Runs on Docker with PostgreSQL 17, Zitadel, Backblaze B2 media delivery, and Umami analytics — completely independent of Vercel/Neon/Cloudinary.

---

## Roadmap

- [x] Portfolio, blog, resume, contact & services showcase
- [x] Digital store, LemonSqueezy checkout, webhooks & license delivery
- [x] Full admin CMS (case studies, client logos, dynamic resume & proof-backed skills, templates, testimonials, reviews, inquiries)
- [x] Zitadel OIDC + native Session API v2 Liquid Glass sign-in UI with TOTP MFA
- [x] Backblaze B2 S3-compatible storage with `sharp` WebP processing & private asset helpers
- [x] 70/20/10 Editorial + Clear Liquid Glass dark mode & Sculpted Blade `F` brand mark
- [x] Self-hosted Umami analytics, multi-stage Docker build & GHCR CI/CD (`staging` + `main`)
- [ ] Publish first `AVAILABLE` templates in the digital store

---

## Contributing

Contributions are welcome. Please open an issue first to discuss proposed changes.

1. Fork the repository
2. Create a feature branch (`git checkout -b feat/your-feature`)
3. Commit with Conventional Commits (`git commit -m 'feat: describe change'`)
4. Open a Pull Request against `main`

---

## License

Licensed under the **Apache License 2.0** — see [LICENSE](LICENSE) for details.

---

## Contact

**Festo Wampamba**

- Website: [www.festoug.com](https://www.festoug.com)
- Email: [festotechug@gmail.com](mailto:festotechug@gmail.com)
- LinkedIn: [Festo Wampamba](https://www.linkedin.com/in/festo-wampamba/)
- GitHub: [@Festo-Wampamba](https://github.com/Festo-Wampamba)

<div align="center">

**Built and designed by [FestoUG](https://www.festoug.com) · Kampala, Uganda**

</div>
