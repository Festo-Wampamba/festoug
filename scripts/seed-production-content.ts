import "dotenv/config";
import { eq, inArray } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "../src/lib/db/schema";

const APPLY = process.argv.includes("--apply");

const DEMO_PROJECT_SLUGS = [
  "festotech",
  "e-commerce",
  "nextevent-ug",
  "lms",
  "mentorship-platform",
  "task-manager",
];

const DEMO_PRODUCT_SLUGS = ["web-template"];

const REAL_PROJECTS: Array<typeof schema.projects.$inferInsert> = [
  {
    title: "CampusHomes",
    slug: "campushomes",
    category: "Web Platform",
    status: "SHIPPED",
    clientName: "CampusHomes Uganda",
    year: "2026",
    techStack: ["Next.js", "NestJS", "PostgreSQL", "Redis", "Docker", "Dokploy"],
    image: "/images/projects/campushomes.webp",
    description:
      "A student housing discovery and listing platform built with a decoupled Next.js frontend and NestJS API backend, backed by PostgreSQL and Redis.",
    aim:
      "Students around Ugandan universities needed one trustworthy place to compare verified accommodation options instead of juggling scattered WhatsApp groups and unreliable listings.",
    impact:
      "Gave CampusHomes a dedicated, searchable storefront with structured property listings, an independent API ready for mobile clients, and self-hosted VPS infrastructure managed through Dokploy.",
    liveUrl: "https://campushomes.co.ug",
    repoUrl: null,
    isFeatured: true,
    isActive: true,
    sortOrder: 1,
  },
  {
    title: "Akolet Properties",
    slug: "akolet-properties",
    category: "Real Estate",
    status: "SHIPPED",
    clientName: "Akolet Properties",
    year: "2026",
    techStack: ["Next.js", "TypeScript", "PostgreSQL", "Docker", "Dokploy"],
    image: "/images/projects/akolet-properties.webp",
    description:
      "A technology-driven real estate web platform showcasing residential and commercial listings in Kampala with streamlined inquiry flows and staging/production VPS pipelines.",
    aim:
      "Akolet needed an authoritative digital presence where prospective buyers and tenants could browse properties cleanly and reach agents without friction.",
    impact:
      "Replaced ad-hoc listing sharing with a fast, branded property site running in isolated production and staging environments on self-hosted infrastructure.",
    liveUrl: "https://www.akolet.co.ug",
    repoUrl: null,
    isFeatured: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    title: "Afridrop Solutions",
    slug: "afridrop-solutions",
    category: "E-Commerce",
    status: "SHIPPED",
    clientName: "Afridrop Solutions",
    year: "2025",
    techStack: ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL", "Drizzle ORM"],
    image: "/images/projects/afridrop-solutions.webp",
    description:
      "A marketing, pool-configuration, and online ordering platform for a swimming-pool construction and equipment company, complete with a client portal.",
    aim:
      "Help customers specify pool requirements clearly and purchase supplies online instead of going back and forth over manual quotes for every inquiry.",
    impact:
      "Unified product browsing, pool configuration, and checkout inside one fast Next.js web application backed by typed PostgreSQL data.",
    liveUrl: "https://www.afridropsolutions.com",
    repoUrl: "https://github.com/Festo-Wampamba/Afridrop",
    isFeatured: true,
    isActive: true,
    sortOrder: 3,
  },
  {
    title: "KORE Standards",
    slug: "kore-standards",
    category: "AI Platform",
    status: "SHIPPED",
    clientName: "KORE Standards",
    year: "2026",
    techStack: ["Next.js", "TypeScript", "PostgreSQL", "Drizzle ORM", "AI Search", "Docker"],
    image: "/images/projects/kore-standards.webp",
    description:
      "An AI-assisted talent gateway connecting Uganda's software engineers with legitimate opportunities using hybrid search and reciprocal rank fusion to filter spam and fake postings.",
    aim:
      "Combat scam job listings and noise while helping vetted Ugandan tech talent stand out to serious global and local teams.",
    impact:
      "Built an end-to-end discovery and matching platform with structured profiles, automated ranking signals, and isolated staging infrastructure.",
    liveUrl: "https://korestandard.com",
    repoUrl: "https://github.com/Festo-Wampamba/kore-standards",
    isFeatured: true,
    isActive: true,
    sortOrder: 4,
  },
  {
    title: "Analysts by KORE",
    slug: "analysts-by-kore",
    category: "AI Platform",
    status: "SHIPPED",
    clientName: "KORE Standards",
    year: "2026",
    techStack: ["Next.js", "TypeScript", "PostgreSQL", "Drizzle ORM", "LLM", "Docker"],
    image: "/images/projects/analysts-by-kore.webp",
    description:
      "An AI equity research workspace where users search a stock ticker for structured analyst-style reports that cleanly separate sourced financial data from AI-written narrative.",
    aim:
      "Eliminate hallucinated investment numbers by enforcing deterministic scoring for rankings while confining the LLM strictly to readable narrative synthesis.",
    impact:
      "Automated daily screening across a curated equity universe and presented clear, auditable research reports through a clean web interface.",
    liveUrl: "https://analysts.korestandard.com",
    repoUrl: "https://github.com/Festo-Wampamba/analysts",
    isFeatured: false,
    isActive: true,
    sortOrder: 5,
  },
  {
    title: "FestoUG Platform",
    slug: "festoug-platform",
    category: "Full-Stack & Infra",
    status: "SHIPPED",
    clientName: "FestoUG (Self-Published)",
    year: "2024–2026",
    techStack: ["Next.js 16", "Zitadel OIDC", "PostgreSQL 17", "Backblaze B2", "Dokploy", "Cloudflare"],
    image: "/images/projects/festoug-platform.webp",
    description:
      "My personal portfolio, CMS, digital template store, blog, and AI assistant — self-hosted on Ubuntu VPS behind Cloudflare Authenticated Origin Pulls, CrowdSec, Zitadel SSO, and Backblaze B2.",
    aim:
      "Replace fragmented SaaS hosting and usage caps with a resilient, zero-egress self-hosted stack that doubles as live proof of how I engineer production systems.",
    impact:
      "Migrated authentication, media, analytics (Umami), and Postgres onto isolated Docker stacks with automated nightly backups and zero ongoing platform fees beyond the VPS.",
    liveUrl: "https://www.festoug.com",
    repoUrl: "https://github.com/Festo-Wampamba/festoug",
    isFeatured: false,
    isActive: true,
    sortOrder: 6,
  },
  {
    title: "ClipVault",
    slug: "clipvault",
    category: "Open Source",
    status: "SHIPPED",
    clientName: "Open Source",
    year: "2026",
    techStack: ["Rust", "Tauri", "React", "TypeScript", "Linux", "GitHub Actions"],
    image: "/images/projects/clipvault.webp",
    description:
      "A local-first, cross-platform clipboard manager for Windows and Linux (Wayland, X11, GNOME, KDE, Sway, Hyprland) built with Rust and Tauri and released through automated CI.",
    aim:
      "Offer developers a fast, privacy-respecting clipboard history tool that never sends copied snippets or credentials to the cloud.",
    impact:
      "Shipped lightweight native binaries across desktop environments with reproducible GitHub Actions releases.",
    liveUrl: null,
    repoUrl: "https://github.com/Festo-Wampamba/clipvault",
    isFeatured: false,
    isActive: true,
    sortOrder: 7,
  },
  {
    title: "Phylax Developer Tools",
    slug: "phylax-tools",
    category: "Open Source",
    status: "SHIPPED",
    clientName: "Phylax",
    year: "2026",
    techStack: ["TypeScript", "Node.js", "MCP", "VS Code API", "CLI"],
    image: "/images/projects/phylax-tools.webp",
    description:
      "Package-trust verification tools across CLI (phylax-cli-js), editor (phylax-vscode), and AI assistant workflows (phylax-mcp) that inspect packages and repositories before installation.",
    aim:
      "Catch risky dependencies and supply-chain issues directly inside developer editors and AI agent loops before untrusted code enters a repo.",
    impact:
      "Enabled teams and AI coding assistants to gate installs on clear trust verdicts and attestations.",
    liveUrl: null,
    repoUrl: "https://github.com/Festo-Wampamba/phylax-cli-js",
    isFeatured: false,
    isActive: true,
    sortOrder: 8,
  },
];

const REAL_CLIENTS: Array<typeof schema.clientLogos.$inferInsert> = [
  { name: "CampusHomes", logoUrl: "/images/client-campus-homes.png", websiteUrl: "https://campushomes.co.ug", wordmark: null, sortOrder: 1, isActive: true },
  { name: "Akolet Properties", logoUrl: "/images/client-akolet-transparent.png", websiteUrl: "https://www.akolet.co.ug", wordmark: "Akolet Properties", sortOrder: 2, isActive: true },
  { name: "Afridrop Solutions", logoUrl: "/images/client-afridrop-transparent.png", websiteUrl: "https://www.afridropsolutions.com", wordmark: null, sortOrder: 3, isActive: true },
  { name: "Phylax", logoUrl: "/images/client-phylax-transparent.png", websiteUrl: null, wordmark: null, sortOrder: 4, isActive: true },
];

const REAL_PRODUCTS: Array<typeof schema.products.$inferInsert> = [
  {
    name: "Hybrid Portfolio & CMS Starter",
    slug: "hybrid-portfolio-cms-starter",
    category: "TEMPLATE",
    price: "29.00",
    currency: "USD",
    availability: "COMING_SOON",
    description:
      "A Next.js 16 editorial portfolio, case-study CMS, blog, and Backblaze B2 media pipeline — pure dark mode, light mode, and Dokploy-ready Docker setup. Join early access via Get Started.",
    thumbnailUrl: "/images/projects/festoug-platform.webp",
    downloadUrl: null,
    previewUrl: "https://www.festoug.com",
    screenshots: [],
    isActive: true,
  },
  {
    name: "Self-Hosted VPS Auth Blueprint",
    slug: "self-hosted-vps-auth-blueprint",
    category: "TEMPLATE",
    price: "39.00",
    currency: "USD",
    availability: "COMING_SOON",
    description:
      "Production-tested Docker Compose configs for Zitadel v4 OIDC, Umami analytics, Traefik with Cloudflare Authenticated Origin Pulls, CrowdSec, and automated restic Postgres backups.",
    thumbnailUrl: "/images/projects/kore-standards.webp",
    downloadUrl: null,
    previewUrl: null,
    screenshots: [],
    isActive: true,
  },
];

const REAL_EDUCATION: Array<typeof schema.educationEntries.$inferInsert> = [
  {
    institution: "Makerere University Business School — Nakawa, Uganda",
    program: "Bachelor's Degree in Business Computing",
    period: "2023 – Present",
    statusLabel: "In progress",
    description:
      "Combining business fundamentals with software systems, data analysis, web server administration, and IT management.",
    sortOrder: 1,
    isActive: true,
  },
  {
    institution: "University of the People — Online",
    program: "Bachelor's Degree in Computer Science",
    period: "2025 – Present",
    statusLabel: "In progress",
    description:
      "Core computer science curriculum covering algorithms, data structures, software engineering, and distributed systems design.",
    sortOrder: 2,
    isActive: true,
  },
  {
    institution: "ALX — Nairobi, Kenya (Remote)",
    program: "Certificate in Software Engineering",
    period: "2023 – 2024",
    statusLabel: "Completed",
    description:
      "Intensive project-based engineering training covering Linux system engineering, Python, Flask APIs, databases, web servers, firewalls, and DNS.",
    sortOrder: 3,
    isActive: true,
  },
];

const REAL_EXPERIENCE: Array<typeof schema.workExperiences.$inferInsert> = [
  {
    role: "Independent Software Engineer & Systems Administrator",
    organization: "FestoUG · Lupora Tech",
    location: "Kampala, Uganda · Remote",
    period: "2022 – Present",
    description:
      "Design, build, and host full-stack web applications and APIs for Ugandan and international clients including CampusHomes, Akolet Properties, Afridrop Solutions, and KORE Standards.\nOperate hardened Ubuntu VPS infrastructure using Docker, Dokploy, Traefik, Cloudflare Zero Trust (mTLS Authenticated Origin Pulls), CrowdSec, Zitadel OIDC, and automated nightly Postgres backups to Backblaze B2.",
    sortOrder: 1,
    isActive: true,
  },
  {
    role: "Programmer",
    organization: "Araknerd Software Development Company",
    location: "Uganda",
    period: "2019 – 2023",
    description:
      "Designed and maintained relational database schemas for production web applications.\nProvided direct technical troubleshooting and production support for end users, resolving bugs and improving system stability.",
    sortOrder: 2,
    isActive: true,
  },
];

const REAL_PROOFS: Array<{
  title: string;
  kind: "Product" | "Client" | "Open source" | "Role" | "Coursework";
  years: string;
  startYear: number;
  summary: string;
  liveUrl: string | null;
  codeUrl: string | null;
  projectSlug: string | null;
  sortOrder: number;
}> = [
  { title: "FestoUG Platform", kind: "Product", years: "2024–now", startYear: 2024, summary: "Portfolio, CMS, digital storefront, blog, Zitadel SSO, Backblaze B2 media, and Umami analytics running on Docker/Dokploy.", liveUrl: "https://www.festoug.com", codeUrl: "https://github.com/Festo-Wampamba/festoug", projectSlug: "festoug-platform", sortOrder: 1 },
  { title: "CampusHomes", kind: "Client", years: "2026", startYear: 2026, summary: "Decoupled Next.js + NestJS housing platform with Postgres and Redis hosted on Dokploy.", liveUrl: "https://campushomes.co.ug", codeUrl: null, projectSlug: "campushomes", sortOrder: 2 },
  { title: "Akolet Properties", kind: "Client", years: "2026", startYear: 2026, summary: "Real estate platform with staging and production environments on self-hosted infrastructure.", liveUrl: "https://www.akolet.co.ug", codeUrl: null, projectSlug: "akolet-properties", sortOrder: 3 },
  { title: "Afridrop Solutions", kind: "Client", years: "2025", startYear: 2025, summary: "Swimming-pool configurator, marketing site, and online checkout built with Next.js and Drizzle.", liveUrl: "https://www.afridropsolutions.com", codeUrl: "https://github.com/Festo-Wampamba/Afridrop", projectSlug: "afridrop-solutions", sortOrder: 4 },
  { title: "KORE Standards", kind: "Product", years: "2026", startYear: 2026, summary: "AI-assisted talent matching platform using hybrid search and PostgreSQL.", liveUrl: "https://korestandard.com", codeUrl: "https://github.com/Festo-Wampamba/kore-standards", projectSlug: "kore-standards", sortOrder: 5 },
  { title: "Analysts by KORE", kind: "Product", years: "2026", startYear: 2026, summary: "Deterministic scoring + LLM narrative equity research platform.", liveUrl: "https://analysts.korestandard.com", codeUrl: "https://github.com/Festo-Wampamba/analysts", projectSlug: "analysts-by-kore", sortOrder: 6 },
  { title: "ClipVault", kind: "Open source", years: "2026", startYear: 2026, summary: "Local-first cross-platform clipboard manager built in Rust, Tauri, and React.", liveUrl: null, codeUrl: "https://github.com/Festo-Wampamba/clipvault", projectSlug: "clipvault", sortOrder: 7 },
  { title: "Phylax Tools", kind: "Open source", years: "2026", startYear: 2026, summary: "CLI, VS Code extension, and MCP server verifying package trust before installation.", liveUrl: null, codeUrl: "https://github.com/Festo-Wampamba/phylax-cli-js", projectSlug: "phylax-tools", sortOrder: 8 },
  { title: "Araknerd", kind: "Role", years: "2019–2023", startYear: 2019, summary: "Programmer maintaining production relational schemas and end-user technical support.", liveUrl: null, codeUrl: null, projectSlug: null, sortOrder: 9 },
  { title: "ALX Software Engineering", kind: "Coursework", years: "2023–2024", startYear: 2023, summary: "Linux servers, Nginx, firewalls, DNS, Python Flask APIs, and MySQL engineering.", liveUrl: null, codeUrl: "https://github.com/Festo-Wampamba/alx-system_engineering-devops", projectSlug: null, sortOrder: 10 },
  { title: "MensaHost & Lab", kind: "Coursework", years: "2026", startYear: 2026, summary: "Production PHP + MySQL + Bind9 DNS stack deployed via Docker and Nginx/Apache.", liveUrl: null, codeUrl: "https://github.com/Festo-Wampamba/mensahost", projectSlug: null, sortOrder: 11 },
];

const REAL_SKILLS: Array<{
  name: string;
  layer: "apps" | "backend" | "infra";
  context: string;
  sortOrder: number;
  proofs: string[];
}> = [
  { name: "Next.js", layer: "apps", context: "App Router production sites and dashboards across FestoUG, CampusHomes, Akolet, Afridrop, and KORE.", sortOrder: 1, proofs: ["FestoUG Platform", "CampusHomes", "Akolet Properties", "Afridrop Solutions", "KORE Standards", "Analysts by KORE"] },
  { name: "React", layer: "apps", context: "Accessible web and desktop interfaces, from client storefronts to Tauri apps.", sortOrder: 2, proofs: ["FestoUG Platform", "CampusHomes", "Afridrop Solutions", "ClipVault"] },
  { name: "TypeScript", layer: "apps", context: "End-to-end typed code from database schemas through API handlers and UI components.", sortOrder: 3, proofs: ["FestoUG Platform", "KORE Standards", "Afridrop Solutions", "Phylax Tools", "ClipVault"] },
  { name: "Tailwind CSS", layer: "apps", context: "Token-driven editorial design systems with clean light and pure dark themes.", sortOrder: 4, proofs: ["FestoUG Platform", "Afridrop Solutions", "KORE Standards"] },
  { name: "Rust · Tauri", layer: "apps", context: "Local-first desktop tooling packaged cleanly for Windows and Linux.", sortOrder: 5, proofs: ["ClipVault"] },

  { name: "Node.js & APIs", layer: "backend", context: "REST APIs, server actions, webhooks, CLI tooling, and MCP servers.", sortOrder: 1, proofs: ["FestoUG Platform", "CampusHomes", "Phylax Tools", "KORE Standards"] },
  { name: "PostgreSQL", layer: "backend", context: "Dedicated containerized Postgres 17 databases with automated nightly dumps.", sortOrder: 2, proofs: ["FestoUG Platform", "CampusHomes", "Akolet Properties", "Afridrop Solutions", "KORE Standards", "Analysts by KORE"] },
  { name: "Drizzle ORM", layer: "backend", context: "Typed SQL schemas, zero-downtime migrations, and transactional queries.", sortOrder: 3, proofs: ["FestoUG Platform", "Afridrop Solutions", "KORE Standards", "Analysts by KORE"] },
  { name: "Zitadel OIDC", layer: "backend", context: "Self-hosted SSO, PKCE OAuth flows, Session API v2, MFA, and multi-org access control.", sortOrder: 4, proofs: ["FestoUG Platform"] },
  { name: "Database design", layer: "backend", context: "Relational data modeling for multi-app production workloads.", sortOrder: 5, proofs: ["Araknerd", "FestoUG Platform", "CampusHomes"] },
  { name: "Payments & Licensing", layer: "backend", context: "Lemon Squeezy license fulfillment, webhook verification, and checkout flows.", sortOrder: 6, proofs: ["FestoUG Platform", "Afridrop Solutions"] },
  { name: "AI & MCP Integration", layer: "backend", context: "LLM assistants, hybrid search ranking, and Model Context Protocol developer tools.", sortOrder: 7, proofs: ["KORE Standards", "Analysts by KORE", "Phylax Tools", "FestoUG Platform"] },
  { name: "Python · PHP · MySQL", layer: "backend", context: "Flask APIs, PHP deployments, and MySQL storage from coursework and client stacks.", sortOrder: 8, proofs: ["ALX Software Engineering", "MensaHost & Lab"] },

  { name: "Linux (Ubuntu)", layer: "infra", context: "Hardened self-managed VPS servers, SSH access control, cron/systemd, and security updates.", sortOrder: 1, proofs: ["FestoUG Platform", "ALX Software Engineering", "MensaHost & Lab"] },
  { name: "Docker · Dokploy", layer: "infra", context: "Isolated Compose stacks, health checks, memory caps, and staging/production environments.", sortOrder: 2, proofs: ["FestoUG Platform", "CampusHomes", "Akolet Properties", "KORE Standards", "MensaHost & Lab"] },
  { name: "Traefik · Nginx · Apache", layer: "infra", context: "Reverse proxies, h2c gRPC routing, Origin CA TLS termination, and CrowdSec middleware.", sortOrder: 3, proofs: ["FestoUG Platform", "ALX Software Engineering", "MensaHost & Lab"] },
  { name: "Cloudflare Zero Trust · AOP", layer: "infra", context: "Authenticated Origin Pulls mTLS, Access policies, DNSSEC, WAF, and zero-egress edge caching.", sortOrder: 4, proofs: ["FestoUG Platform"] },
  { name: "Backblaze B2 · Restic", layer: "infra", context: "S3-compatible Public Media CDN, Private Asset buckets, and off-site encrypted DB backups.", sortOrder: 5, proofs: ["FestoUG Platform"] },
  { name: "CI/CD (GitHub Actions)", layer: "infra", context: "Automated lint, typecheck, CodeQL, GHCR container builds, and branch releases.", sortOrder: 6, proofs: ["FestoUG Platform", "ClipVault", "Phylax Tools"] },
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");

  console.log(`Mode: ${APPLY ? "APPLY (writing changes)" : "DRY RUN (no changes written)"}`);
  console.log(`Will remove ${DEMO_PROJECT_SLUGS.length} demo projects and ${DEMO_PRODUCT_SLUGS.length} demo products (preserving all existing verified testimonials).`);
  console.log(`Will upsert ${REAL_PROJECTS.length} shipped case studies, ${REAL_CLIENTS.length} verified client logos, ${REAL_PRODUCTS.length} coming-soon templates, ${REAL_EDUCATION.length} education entries, ${REAL_EXPERIENCE.length} work roles, ${REAL_PROOFS.length} skill proofs, and ${REAL_SKILLS.length} skills.`);

  if (!APPLY) return;

  const client = postgres(url, { max: 1 });
  const db = drizzle(client, { schema });

  try {
    await db.transaction(async (tx) => {
      // 1. Purge demo projects & demo products
      await tx.delete(schema.projects).where(inArray(schema.projects.slug, DEMO_PROJECT_SLUGS));
      await tx.delete(schema.products).where(inArray(schema.products.slug, DEMO_PRODUCT_SLUGS));

      // 2. Preserve existing testimonials — Festo confirmed all 5 current rows are real clients.
      // (Manage or edit quotes anytime in /admin/testimonials.)

      // 3. Upsert real shipped Case Studies
      const projectIdBySlug = new Map<string, string>();
      for (const proj of REAL_PROJECTS) {
        const [saved] = await tx
          .insert(schema.projects)
          .values(proj)
          .onConflictDoUpdate({
            target: schema.projects.slug,
            set: {
              title: proj.title,
              category: proj.category,
              status: proj.status,
              clientName: proj.clientName,
              year: proj.year,
              techStack: proj.techStack,
              description: proj.description,
              aim: proj.aim,
              impact: proj.impact,
              liveUrl: proj.liveUrl,
              repoUrl: proj.repoUrl,
              isFeatured: proj.isFeatured,
              isActive: proj.isActive,
              sortOrder: proj.sortOrder,
              updatedAt: new Date(),
            },
          })
          .returning({ id: schema.projects.id, slug: schema.projects.slug });
        projectIdBySlug.set(saved.slug, saved.id);
      }

      // 4. Replace verified Client Logos idempotently (by name)
      for (const cl of REAL_CLIENTS) {
        const existing = await tx.select({ id: schema.clientLogos.id }).from(schema.clientLogos).where(eq(schema.clientLogos.name, cl.name));
        if (existing.length === 0) {
          await tx.insert(schema.clientLogos).values(cl);
        } else {
          await tx.update(schema.clientLogos).set(cl).where(eq(schema.clientLogos.id, existing[0].id));
        }
      }

      // 5. Upsert honest COMING_SOON Templates
      for (const prod of REAL_PRODUCTS) {
        await tx
          .insert(schema.products)
          .values(prod)
          .onConflictDoUpdate({
            target: schema.products.slug,
            set: {
              name: prod.name,
              category: prod.category,
              price: prod.price,
              availability: prod.availability,
              description: prod.description,
              previewUrl: prod.previewUrl,
              isActive: prod.isActive,
              updatedAt: new Date(),
            },
          });
      }

      // 6. Seed Education (idempotent by institution + program)
      const existingEdu = await tx.select().from(schema.educationEntries);
      if (existingEdu.length === 0) {
        await tx.insert(schema.educationEntries).values(REAL_EDUCATION);
      }

      // 7. Seed Work Experience (only if empty so admin edits are never clobbered)
      const existingExp = await tx.select().from(schema.workExperiences);
      if (existingExp.length === 0) {
        await tx.insert(schema.workExperiences).values(REAL_EXPERIENCE);
      }

      // 8. Upsert Skill Proofs
      const proofIdByTitle = new Map<string, string>();
      for (const p of REAL_PROOFS) {
        const [saved] = await tx
          .insert(schema.skillProofs)
          .values({
            title: p.title,
            kind: p.kind,
            years: p.years,
            startYear: p.startYear,
            summary: p.summary,
            liveUrl: p.liveUrl,
            codeUrl: p.codeUrl,
            projectId: p.projectSlug ? (projectIdBySlug.get(p.projectSlug) ?? null) : null,
            sortOrder: p.sortOrder,
            isActive: true,
          })
          .onConflictDoUpdate({
            target: schema.skillProofs.title,
            set: {
              kind: p.kind,
              years: p.years,
              startYear: p.startYear,
              summary: p.summary,
              liveUrl: p.liveUrl,
              codeUrl: p.codeUrl,
              projectId: p.projectSlug ? (projectIdBySlug.get(p.projectSlug) ?? null) : null,
              sortOrder: p.sortOrder,
              updatedAt: new Date(),
            },
          })
          .returning({ id: schema.skillProofs.id, title: schema.skillProofs.title });
        proofIdByTitle.set(saved.title, saved.id);
      }

      // 9. Upsert Skills & Link Proofs
      for (const s of REAL_SKILLS) {
        const [savedSkill] = await tx
          .insert(schema.skills)
          .values({
            name: s.name,
            layer: s.layer,
            context: s.context,
            sortOrder: s.sortOrder,
            isActive: true,
          })
          .onConflictDoUpdate({
            target: schema.skills.name,
            set: {
              layer: s.layer,
              context: s.context,
              sortOrder: s.sortOrder,
              updatedAt: new Date(),
            },
          })
          .returning({ id: schema.skills.id });

        await tx.delete(schema.skillProofLinks).where(eq(schema.skillProofLinks.skillId, savedSkill.id));
        const linkValues = s.proofs
          .map((title) => proofIdByTitle.get(title))
          .filter((pid): pid is string => Boolean(pid))
          .map((proofId) => ({ skillId: savedSkill.id, proofId }));
        if (linkValues.length > 0) {
          await tx.insert(schema.skillProofLinks).values(linkValues).onConflictDoNothing();
        }
      }
    });

    console.log("SUCCESS: Real production content seeded cleanly.");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
