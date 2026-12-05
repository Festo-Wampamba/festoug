// Skills Blueprint data. A tool is listed only if a proof (project or role) backs it.
// "Since" years are derived from the earliest proof, so they can't drift from the evidence.

export const LAYERS = [
  { id: "apps", title: "Applications", summary: "What your customers see and touch." },
  { id: "backend", title: "Backend & data", summary: "The logic and data behind it." },
  { id: "infra", title: "Infrastructure & networks", summary: "Where it runs and how it stays up." },
] as const;

export type LayerId = (typeof LAYERS)[number]["id"];

interface ToolDef {
  id: string;
  name: string;
  layer: LayerId;
  context: string;
}

export const TOOLS = [
  { id: "nextjs", name: "Next.js", layer: "apps", context: "App Router products in production: this site, KORE, analysts and Afridrop." },
  { id: "react", name: "React", layer: "apps", context: "Interfaces for the web and the desktop, from storefronts to a Tauri app." },
  { id: "typescript", name: "TypeScript", layer: "apps", context: "Typed end to end, from database schema to the button you click." },
  { id: "tailwind", name: "Tailwind CSS", layer: "apps", context: "Token-driven design systems, like this site's Forest Luxe theme." },
  { id: "rust", name: "Rust · Tauri", layer: "apps", context: "ClipVault: a local-first desktop clipboard manager for Windows and Linux." },
  { id: "node", name: "Node.js & APIs", layer: "backend", context: "Route handlers, server actions and REST APIs behind every web project." },
  { id: "postgres", name: "PostgreSQL", layer: "backend", context: "The primary database for this site, KORE, analysts and Afridrop." },
  { id: "drizzle", name: "Drizzle ORM", layer: "backend", context: "Typed schemas and migrations across four production apps." },
  { id: "data-design", name: "Database design", layer: "backend", context: "Araknerd: databases for 5 web applications serving 10,000+ daily users." },
  { id: "mysql", name: "MySQL", layer: "backend", context: "Storage for MensaHost, the MENSA lab stack and the ALX AirBnB clone." },
  { id: "php", name: "PHP", layer: "backend", context: "MensaHost: a production PHP application on a hardened Ubuntu server." },
  { id: "python", name: "Python", layer: "backend", context: "ALX coursework: the AirBnB clone console, Flask API and MySQL storage." },
  { id: "auth-payments", name: "Auth & payments", layer: "backend", context: "Better Auth, Lemon Squeezy licensing and Flutterwave checkout in live products." },
  { id: "ai", name: "AI integration", layer: "backend", context: "LLM features in KORE, analysts and this site's Festo AI assistant." },
  { id: "linux", name: "Linux", layer: "infra", context: "Self-managed Ubuntu servers, from ALX system engineering to production hosts." },
  { id: "docker", name: "Docker", layer: "infra", context: "Containerised apps and databases for KORE, analysts and the MENSA lab." },
  { id: "webserver", name: "Nginx · Apache", layer: "infra", context: "Reverse proxies, virtual hosts and load balancing in front of live apps." },
  { id: "network", name: "DNS · firewalls · TLS", layer: "infra", context: "ufw hardening, DNS records and Let's Encrypt certificates on live servers." },
  { id: "cicd", name: "CI/CD", layer: "infra", context: "GitHub Actions pipelines that test, build and release on every push." },
  { id: "vercel", name: "Vercel", layer: "infra", context: "Production hosting for this site and KORE." },
] as const satisfies readonly ToolDef[];

export type ToolId = (typeof TOOLS)[number]["id"];

export interface Proof {
  id: string;
  name: string;
  kind: "Product" | "Client" | "Open source" | "Coursework" | "Role";
  years: string;
  startYear: number;
  summary: string;
  liveUrl?: string;
  codeUrl?: string;
  tools: readonly ToolId[];
}

export const PROOFS: readonly Proof[] = [
  {
    id: "festoug",
    name: "This site",
    kind: "Product",
    years: "2024–now",
    startYear: 2024,
    summary: "Portfolio, store, blog and CMS with accounts, licence payments and an AI assistant.",
    codeUrl: "https://github.com/Festo-Wampamba/festoug",
    tools: ["nextjs", "react", "typescript", "tailwind", "node", "postgres", "drizzle", "auth-payments", "ai", "cicd", "vercel"],
  },
  {
    id: "kore",
    name: "KORE",
    kind: "Product",
    years: "2026",
    startYear: 2026,
    summary: "An AI-assisted gateway that matches Uganda's tech talent with opportunities.",
    liveUrl: "https://korestandard.com",
    codeUrl: "https://github.com/Festo-Wampamba/kore-standards",
    tools: ["nextjs", "react", "typescript", "tailwind", "node", "postgres", "drizzle", "ai", "docker", "vercel"],
  },
  {
    id: "analysts",
    name: "analysts",
    kind: "Product",
    years: "2026",
    startYear: 2026,
    summary: "AI equity research: search any ticker for a structured analyst-style report.",
    liveUrl: "https://analysts.korestandard.com",
    codeUrl: "https://github.com/Festo-Wampamba/analysts",
    tools: ["nextjs", "react", "typescript", "node", "postgres", "drizzle", "ai", "docker"],
  },
  {
    id: "afridrop",
    name: "Afridrop",
    kind: "Client",
    years: "2025",
    startYear: 2025,
    summary: "A fast marketing and ordering platform for a swimming-pool company, with online checkout.",
    liveUrl: "https://www.afridropsolutions.com",
    codeUrl: "https://github.com/Festo-Wampamba/Afridrop",
    tools: ["nextjs", "react", "typescript", "tailwind", "postgres", "drizzle", "auth-payments"],
  },
  {
    id: "clipvault",
    name: "ClipVault",
    kind: "Open source",
    years: "2026",
    startYear: 2026,
    summary: "A local-first clipboard manager for Windows and Linux, released through CI.",
    codeUrl: "https://github.com/Festo-Wampamba/clipvault",
    tools: ["rust", "react", "typescript", "linux", "cicd"],
  },
  {
    id: "mensahost",
    name: "MensaHost",
    kind: "Product",
    years: "2026",
    startYear: 2026,
    summary: "A production PHP application deployed on a firewalled Ubuntu server with TLS.",
    codeUrl: "https://github.com/Festo-Wampamba/mensahost",
    tools: ["php", "mysql", "linux", "webserver", "network"],
  },
  {
    id: "mensa-lab",
    name: "MENSA lab infrastructure",
    kind: "Coursework",
    years: "2026",
    startYear: 2026,
    summary: "Containerised web, database and DNS services for a university practical lab.",
    codeUrl: "https://github.com/Festo-Wampamba/mensa-project",
    tools: ["php", "mysql", "linux", "docker", "webserver", "network"],
  },
  {
    id: "araknerd",
    name: "Araknerd",
    kind: "Role",
    years: "2019–2023",
    startYear: 2019,
    summary: "Programmer: designed the databases behind 5 web applications used by 10,000+ people daily.",
    tools: ["data-design"],
  },
  {
    id: "alx-devops",
    name: "ALX system engineering",
    kind: "Coursework",
    years: "2023",
    startYear: 2023,
    summary: "Server setup, web servers, load balancers, firewalls and DNS from the ALX programme.",
    codeUrl: "https://github.com/Festo-Wampamba/alx-system_engineering-devops",
    tools: ["linux", "webserver", "network"],
  },
  {
    id: "airbnb",
    name: "AirBnB clone",
    kind: "Coursework",
    years: "2023–2024",
    startYear: 2023,
    summary: "A Python console, Flask REST API and MySQL storage, built in four iterations.",
    codeUrl: "https://github.com/Festo-Wampamba/AirBnB_clone_v4",
    tools: ["python", "mysql"],
  },
];

export const DEFAULT_PROOF_ID = "festoug";

export function getProofsForTool(toolId: ToolId): Proof[] {
  return PROOFS.filter((proof) => proof.tools.includes(toolId));
}

export function getToolSince(toolId: ToolId): number {
  return Math.min(...getProofsForTool(toolId).map((proof) => proof.startYear));
}
