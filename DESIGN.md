---
name: FestoUG
description: Editorial 70/20/10 design system — warm ivory & pure obsidian with one emerald accent, Instrument Serif display + Helvetica Neue / Inter body, and zero robotic clutter.
---

# FestoUG design system

The portfolio shows the same craft as the engineering work behind it. It borrows the calm editorial rhythm of human-designed hybrid portfolio and studio sites: full-bleed warm ivory and pure obsidian bands, expressive serif headlines paired with crisp neo-grotesque body copy, real project screenshots, verifiable proofs, and zero fabricated metrics or robotic lighting effects.

## Brand mark — Sculpted Blade `F`

- **Primary symbol (Sculpted Blade `F`):** Pure monochrome aerospace-precision uppercase `F` built from three clean cubic-Bézier shapes on a `64×64` grid (`public/brand/logo-mark.svg`, React components `<BrandMark />` and `<BrandLockup />` in `src/components/brand/brand-logo.tsx`): arched floating crown wing, nested upper spine, and sweeping forward mid-blade tapering smoothly to a razor point.
- **Wordmark:** Wide-tracked uppercase **`F E S T O U G`** outlined from `League Spartan SemiBold` (SIL OFL 1.1).
- **Single-color discipline:** Never add gradients, drop shadows, or glows to the mark. Use `#111110` (Obsidian) on light surfaces, `#F5F3EF` (Alabaster) on dark surfaces, `currentColor` inside theme-aware UI, and Alabaster on a `#145C43` (Deep Emerald) rounded tile for app icons and browser favicons.

## 70 / 20 / 10 Palette — Pure Dark Mode + One Emerald Accent

One single accent color (**Emerald**, aligned with the `FESTOUG` brand and the ByZagid palette swatch) carries every brand highlight. Dark mode is **pure neutral obsidian** (`#0A0A0B`), never green-tinted.

- **70%** calm primary canvas (warm ivory in light mode; pure obsidian in dark mode)
- **20%** neutral contrast structure (crisp white/charcoal surfaces, ink text, hairlines, high-contrast bands, footer)
- **10%** one standout Emerald accent (active states, links, key highlights, subtle status dots)

| Role | Light | Dark (Pure Obsidian) |
| --- | --- | --- |
| Canvas (70%) | `#F6F2EA` | `#0A0A0B` |
| Surface / Card (20%) | `#FFFFFF` | `#141416` |
| Elevated / Muted | `#ECE6DA` | `#1B1B1F` |
| Contrast Band / Footer | `#111110` | `#0F0F11` |
| Main Text | `#111110` | `#F5F3EF` |
| Supporting Text | `#52524E` | `#A1A1AA` |
| Structural Border | `#E4DDD0` | `#26262A` |
| Input Border | `#B8B0A0` | `#3A3A40` |
| **Accent — Emerald (10%)** | `#145C43` | `#29A87A` |
| Accent Ink (text-safe AA) | `#145C43` | `#34D399` |
| Accent Soft Surface | `#E7F2EC` | `#122921` |
| Text on Accent / Dark CTA | `#FFFFFF` | `#081611` |
| Destructive | `#B42318` | `#F87171` |

Semantic Tailwind tokens (`background`, `foreground`, `card`, `primary`, `primary-foreground`, `secondary`, `muted`, `muted-foreground`, `border`, `input`, `ring`) are the sole source of truth. Legacy aliases (`orange-yellow-crayola`, `eerie-black-1`, `jet`, `white-2`, etc.) map cleanly to these neutral + emerald tokens so older dashboard/admin surfaces inherit pure dark mode and one accent automatically.

## Typography

- **Display / Editorial headlines:** `Instrument Serif` (loaded via `next/font/google`, regular + italic) — used selectively for hero statements and section titles (with at most one italic emphasis word per headline, e.g., *"Software that **ships** and lasts."*).
- **Body, navigation & UI controls:** `"Helvetica Neue", var(--font-inter), ui-sans-serif, system-ui, sans-serif` (`Inter` loaded via `next/font/google` for cross-OS consistency with Helvetica Neue metrics).
- **Code, stack tags & metadata:** `Geist Mono` (`--font-geist-mono`).
- Minimum body size `16px` with generous `1.65` line height and `<= 68ch` line length on prose.

## Layout & Anti-Robotic Discipline

- **Signature sidebar + floating pill navbar layout:** Keeps Festo's left profile sidebar and main `.glass-panel` (with Clear Liquid Glass specular refraction rims in pure obsidian dark mode), paired with a clean 2-column Case Studies grid (real covers, Aim/Impact detail pages) and the pure-obsidian Production Stack / Tools band.
- **Alternating calm bands inside the main panel:** Warm ivory canvas in light mode and pure obsidian `#0A0A0B` in dark mode with crisp hairline borders and zero robotic spotlight-tracking cursor glows or idle icon loops.
- **No fake claims or clichés:** Zero self-rated skill percentage bars, zero fabricated counters (`50+`, `200%`, `98%`), zero generic `Client 1–6` logos. Every **Skill** links to a real **Skill Proof**; every **Case Study** states *What it does*, *Aim*, and *Client Impact*; `QUEUED` work sits cleanly in its own compact strip below `SHIPPED` work.
- **iOS Clear Liquid Glass Login UI (`/auth/signin`):** Full-viewport blurred transparent surface adapting to light and pure dark mode (zero forest photo), glowing specular-rimmed `.liquid-glass` card, Sculpted Blade `F` mark, `Sign In` / `Sign Up` underline tabs, inline **show/hide password eye toggle**, Forgot password, TOTP step, and Google/GitHub triggers — powered directly by Zitadel Session API v2 once `ZITADEL_LOGIN_PAT` and `ZITADEL_PROJECT_ID` are set (see `docs/adr/0002-custom-login-ui-session-api.md`).

## Motion & Accessibility

- Short, purposeful hover/press transitions using `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` only on interactive controls and subtle reveals.
- **Banned:** continuous floating icons (`work-float`), scanning line loops (`edu-scan`), spotlight border-lighting boxes (`.spotlight-card`), bouncing dots, or unprompted ambient shimmer.
- WCAG 2.1 AA contrast (`>= 4.5:1`) verified separately in light mode and pure dark mode. Full keyboard navigation, visible focus rings, `>= 44px` touch targets, `prefers-reduced-motion` honored everywhere.
