# Skills Blueprint — design spec

Status: **draft, awaiting Festo's approval**. Agreed in a grilling session on 2026-12-05.

## Goal

Replace the static pill grid under "My Skills" on `/resume` with an interactive **stack blueprint**. Its job is to answer a client's question: "Has Festo built *my* kind of thing, and can I see it?"

Success = a visitor gets from a skill they care about to real, linked work that proves it in one or two interactions.

## Decisions

| # | Decision |
|---|---|
| Audience | Clients first. Recruiters get scannable keywords as a side effect. |
| Placement | Replaces the `SkillTags` block on `src/app/(main)/resume/page.tsx`. No home-page section for now. |
| Structure | Three capability layers that match the home-page pills: **Applications → Backend & data → Infrastructure & networks**. The "Professional" soft-skill group is dropped. |
| Proof | Each tool shows the year you started using it ("since"), the projects that used it, and a one-line real context. No percentages, no GitHub counts, no certificates. A skill appears only if a project or role backs it. |
| Data | A typed static file, `src/content/skills.ts`. No DB table, migration or admin UI. |
| Signature | Selecting a project draws a gold **trace** down through the layers. It connects the tools shipped together in that project. |
| Default state | "This site" is pre-selected, so its trace is drawn when the section enters view. |
| Motion | Engineered and restrained. Nothing loops and nothing moves while idle. Reduced motion renders the final state instantly. |

## Content

Layers and tools (the "since" years and context lines are for Festo to confirm when building):

- **Applications**: Next.js, React, TypeScript (absorbs JavaScript), Tailwind CSS, Rust/Tauri (desktop).
- **Backend & data**: Node.js (absorbs REST APIs), PostgreSQL, Drizzle ORM, MySQL, PHP, Python, Auth & payments, AI integration.
- **Infrastructure & networks**: Linux, Docker, Nginx/Apache, DNS·firewalls·TLS, CI/CD, Vercel.

Proof projects (stacks read from the public GitHub READMEs):

| Project | Tools | Link |
|---|---|---|
| This site (festoug) | Next.js, React, TypeScript, Tailwind, Node.js, PostgreSQL, Drizzle, Auth & payments, AI integration, Linux, Docker, Nginx, CI/CD, Vercel | github.com/Festo-Wampamba/festoug |
| Afridrop (client) | Next.js, React, TypeScript, Tailwind, PostgreSQL (Supabase), Drizzle, Auth & payments (Flutterwave) | repo / portfolio slug |
| analysts | Next.js, React, TypeScript, PostgreSQL, Drizzle, AI integration, Docker | repo |
| KORE | Next.js, React, TypeScript, Tailwind, PostgreSQL, Drizzle, AI integration, Docker, Vercel | repo |
| MensaHost | PHP, MySQL, Linux, Nginx/Apache, DNS·firewalls·TLS | repo |
| mensa-project | PHP, MySQL, Docker, Nginx/Apache, DNS·firewalls·TLS | repo |
| ClipVault | Rust/Tauri, React, TypeScript, CI/CD, Linux | repo |
| AirBnB clone (ALX coursework) | Python, MySQL | repo |
| Araknerd (role, 2019–2023) | MySQL/PostgreSQL context: "5 production databases, 10k daily users" | no link |

Not included: Nextevent UG, until its stack is known. VPN and LAN/WAN networking, because there is no proof. **Follow-up:** the services page still claims them.

Each project links to `/portfolio/[slug]` if it exists there, otherwise to its GitHub repo.

## Interaction

- Tools are nodes in their layer. Clicking or tapping a tool selects it, and the panel shows its since-year and context line.
- All projects live in a **"Shipped work" rail**. When a tool is selected, its projects get a "Uses X" tag and the label counts them ("3 of 10 use Docker").
- Clicking a project wires it up: a gold **cable** (sheath, core and glint strokes, with jack-style ports at each tool) runs edge to edge through its tools. It sags slightly within a row and S-bends between rows. A ladder variant was prototyped and rejected, because its rungs read as noise at chip scale.
- The connector redraws only on click. No hover preview, since rapid re-triggers would restart the draw-in.
- The panel always states the connection in text: "Shipped together: Next.js · PostgreSQL · Docker …".
- Wide container (≥60rem): board and panel share one row at equal height, and the rail spans beneath both as an even 5-column grid.
- Narrow: board, then the rail as one sideways-scrolling, snapping row with the next card peeking in, then the panel. Selecting a tool scrolls the rail to its first project.

## Motion

- Entrance happens once, when the section first scrolls into view. Layer rules draw in over about 600ms with `--ease-out` (CSS `stroke-dashoffset`), and nodes settle with a short stagger.
- Selection: panel content changes in about 200ms. The trace draws in about 400ms with `--ease-out`.
- `prefers-reduced-motion`: no draw-in, no stagger. The trace and panel swap instantly. Content is never hidden waiting for an animation.
- Use CSS first. Use the installed `motion` library only if CSS can't do it. No new dependencies.

## Accessibility

- Server-rendered semantic HTML: one heading per layer, tools as lists. Fully readable without JavaScript.
- Tools and projects are `<button aria-pressed>`. The panel is `aria-live="polite"`.
- The SVG trace is `aria-hidden`. Its meaning is repeated in panel text.
- A selected node changes border and font weight, not only colour. Focus is visible in both themes.
- Tab order is the reading order. No roving-tabindex widget.
- Touch targets are at least 44px. Check light and dark contrast separately (WCAG AA).

## Architecture

- `src/content/skills.ts`: typed `layers`, `tools` and `projects`. Projects reference tools by id.
- `src/components/marketing/skills-blueprint.tsx`: the server component renders the markup from the data.
- A small client island handles selection state and the trace. Trace points come from node positions (`getBoundingClientRect`), and the trace is recomputed on resize with `ResizeObserver`.
- Tokens come from `globals.css` only: forest for primary/selected, gold for the trace (decorative). No new colours.
- Budget: about 6KB of extra client JS, and zero layout shift (the panel's minimum height is reserved).
- `SkillTags` is deleted if nothing else uses it.

## Verification

- `src/content/skills.test.ts` (`node:test`, run with `pnpm test`): every tool a project references exists, and every tool has at least one proof project or role.
- Typecheck and production build.
- Browser checks: light and dark themes, reduced motion, a 375px phone, a tablet, desktop, keyboard-only use, and no layout shift on load.

## Out of scope

Home-page teaser, a DB-backed or admin-editable version, GitHub live stats, and a `techStack` column on `project`.
