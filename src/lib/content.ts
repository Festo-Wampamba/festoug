import { revalidateTag, unstable_cache } from "next/cache";
import { and, asc, count, desc, eq } from "drizzle-orm";

import { withRetry } from "@/lib/db";
import {
  blogPosts,
  clientLogos,
  educationEntries,
  products,
  projects,
  reviews,
  services,
  skillProofLinks,
  skillProofs,
  skills,
  testimonials,
  workExperiences,
} from "@/lib/db/schema";
import { PublicLists } from "@/lib/public-lists";
import { reviveDates } from "@/lib/revive-dates";

/**
 * Cached reads for the public content pages. Each query runs against the
 * database at most once per hour (or until an admin save clears its tag).
 */
export type ContentTag =
  | "projects"
  | "blog"
  | "services"
  | "testimonials"
  | "products"
  | "reviews"
  | "clients"
  | "education"
  | "experience"
  | "skills";

const HOUR = 60 * 60;

// Route handlers and page bundles must invalidate the same in-process entries.
const runtime = globalThis as typeof globalThis & { festougLists?: PublicLists };
const lists = runtime.festougLists ??= new PublicLists();

export function revalidateContent(...tags: ContentTag[]) {
  lists.clear();
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
}

function cached<Args extends unknown[], R>(fn: (...args: Args) => Promise<R>, key: string, tags: ContentTag[]) {
  const run = unstable_cache(fn, [key], { tags, revalidate: HOUR });
  return async (...args: Args): Promise<R> => reviveDates(await run(...args));
}

function publicList<R>(fn: () => Promise<R>, key: string, tags: ContentTag[]) {
  const load = cached(fn, key, tags);
  return () => process.env.NODE_ENV === "production" ? lists.read(key, load) : load();
}

// ─── Home ─────────────────────────────────────────────────────────────────────

export const getActiveServices = publicList(
  () => withRetry((db) => db.query.services.findMany({ where: eq(services.isActive, true), orderBy: [asc(services.sortOrder)] })),
  "active-services",
  ["services"],
);

export const getActiveTestimonials = publicList(
  () => withRetry((db) => db.query.testimonials.findMany({ where: eq(testimonials.isActive, true), orderBy: [asc(testimonials.sortOrder)] })),
  "active-testimonials",
  ["testimonials"],
);

export const getActiveClientLogos = publicList(
  () => withRetry((db) => db.select().from(clientLogos).where(eq(clientLogos.isActive, true)).orderBy(asc(clientLogos.sortOrder), asc(clientLogos.name))),
  "active-client-logos",
  ["clients"],
);

// ─── Projects / Case Studies ──────────────────────────────────────────────────

export const getFeaturedProjects = cached(
  (limit: number) =>
    withRetry((db) =>
      db
        .select()
        .from(projects)
        .where(and(eq(projects.isActive, true), eq(projects.status, "SHIPPED")))
        .orderBy(desc(projects.isFeatured), asc(projects.sortOrder))
        .limit(limit),
    ),
  "featured-projects",
  ["projects"],
);

export const getActiveProjects = publicList(
  () => withRetry((db) => db.select().from(projects).where(eq(projects.isActive, true)).orderBy(asc(projects.sortOrder))),
  "active-projects",
  ["projects"],
);

export const getProjectBySlug = cached(
  async (slug: string) => (await withRetry((db) => db.query.projects.findFirst({ where: eq(projects.slug, slug) }))) ?? null,
  "project-by-slug",
  ["projects"],
);

// ─── Resume (Education, Work Experience, Skills & Proofs) ─────────────────────

export const getActiveEducation = publicList(
  () => withRetry((db) => db.select().from(educationEntries).where(eq(educationEntries.isActive, true)).orderBy(asc(educationEntries.sortOrder))),
  "active-education",
  ["education"],
);

export const getActiveWorkExperience = publicList(
  () => withRetry((db) => db.select().from(workExperiences).where(eq(workExperiences.isActive, true)).orderBy(asc(workExperiences.sortOrder))),
  "active-work-experience",
  ["experience"],
);

export interface SkillsBlueprintData {
  skills: {
    id: string;
    name: string;
    layer: "apps" | "backend" | "infra";
    context: string;
    sinceYear: number | null;
    proofIds: string[];
  }[];
  proofs: {
    id: string;
    title: string;
    kind: "Product" | "Client" | "Open source" | "Role" | "Coursework";
    years: string;
    startYear: number;
    summary: string;
    liveUrl: string | null;
    codeUrl: string | null;
    projectSlug: string | null;
    skillIds: string[];
  }[];
}

export const getActiveSkillsBlueprint = publicList(
  async (): Promise<SkillsBlueprintData> => {
    const [skillRows, proofRows, linkRows, projectRows] = await withRetry((db) =>
      Promise.all([
        db.select().from(skills).where(eq(skills.isActive, true)).orderBy(asc(skills.sortOrder), asc(skills.name)),
        db.select().from(skillProofs).where(eq(skillProofs.isActive, true)).orderBy(asc(skillProofs.sortOrder), asc(skillProofs.startYear)),
        db.select().from(skillProofLinks),
        db.select({ id: projects.id, slug: projects.slug }).from(projects).where(eq(projects.isActive, true)),
      ]),
    );

    const activeSkillIds = new Set(skillRows.map((s) => s.id));
    const activeProofIds = new Set(proofRows.map((p) => p.id));
    const proofById = new Map(proofRows.map((p) => [p.id, p]));
    const projectSlugById = new Map(projectRows.map((p) => [p.id, p.slug]));

    const proofIdsBySkill = new Map<string, string[]>();
    const skillIdsByProof = new Map<string, string[]>();

    for (const link of linkRows) {
      if (!activeSkillIds.has(link.skillId) || !activeProofIds.has(link.proofId)) continue;
      const pList = proofIdsBySkill.get(link.skillId) ?? [];
      pList.push(link.proofId);
      proofIdsBySkill.set(link.skillId, pList);

      const sList = skillIdsByProof.get(link.proofId) ?? [];
      sList.push(link.skillId);
      skillIdsByProof.set(link.proofId, sList);
    }

    return {
      skills: skillRows.map((s) => {
        const pIds = proofIdsBySkill.get(s.id) ?? [];
        const years = pIds
          .map((pid) => proofById.get(pid)?.startYear)
          .filter((y): y is number => typeof y === "number");
        return {
          id: s.id,
          name: s.name,
          layer: s.layer,
          context: s.context,
          sinceYear: years.length > 0 ? Math.min(...years) : null,
          proofIds: pIds,
        };
      }),
      proofs: proofRows.map((p) => ({
        id: p.id,
        title: p.title,
        kind: p.kind,
        years: p.years,
        startYear: p.startYear,
        summary: p.summary,
        liveUrl: p.liveUrl,
        codeUrl: p.codeUrl,
        projectSlug: p.projectId ? (projectSlugById.get(p.projectId) ?? null) : null,
        skillIds: skillIdsByProof.get(p.id) ?? [],
      })),
    };
  },
  "active-skills-blueprint",
  ["skills", "projects"],
);

// ─── Blog ─────────────────────────────────────────────────────────────────────

export const getPublishedPostCount = cached(
  async () => {
    const [{ value }] = await withRetry((db) => db.select({ value: count() }).from(blogPosts).where(eq(blogPosts.isPublished, true)));
    return value;
  },
  "published-post-count",
  ["blog"],
);

export const getPublishedPosts = cached(
  (limit: number, offset: number) =>
    withRetry((db) =>
      db
        .select({
          id: blogPosts.id,
          title: blogPosts.title,
          slug: blogPosts.slug,
          excerpt: blogPosts.excerpt,
          coverImage: blogPosts.coverImage,
          category: blogPosts.category,
          isFeatured: blogPosts.isFeatured,
          publishedAt: blogPosts.publishedAt,
          createdAt: blogPosts.createdAt,
        })
        .from(blogPosts)
        .where(eq(blogPosts.isPublished, true))
        .orderBy(desc(blogPosts.publishedAt), desc(blogPosts.createdAt))
        .limit(limit)
        .offset(offset),
    ),
  "published-posts",
  ["blog"],
);

export const getPostBySlug = cached(
  async (slug: string) => (await withRetry((db) => db.query.blogPosts.findFirst({ where: eq(blogPosts.slug, slug) }))) ?? null,
  "post-by-slug",
  ["blog"],
);

// ─── Store / Templates ────────────────────────────────────────────────────────

export const getActiveProducts = cached(
  () =>
    withRetry((db) =>
      db
        .select({
          id: products.id,
          name: products.name,
          slug: products.slug,
          description: products.description,
          price: products.price,
          category: products.category,
          thumbnailUrl: products.thumbnailUrl,
          availability: products.availability,
        })
        .from(products)
        .where(eq(products.isActive, true))
        .orderBy(desc(products.createdAt)),
    ),
  "active-products",
  ["products"],
);

export const getProductBySlug = cached(
  async (slug: string) => (await withRetry((db) => db.query.products.findFirst({ where: eq(products.slug, slug) }))) ?? null,
  "product-by-slug",
  ["products"],
);

export const getApprovedReviews = cached(
  (productId: string) =>
    withRetry((db) =>
      db.query.reviews.findMany({
        where: and(eq(reviews.productId, productId), eq(reviews.status, "APPROVED")),
        with: { user: { columns: { id: true, name: true, image: true } } },
        orderBy: [desc(reviews.createdAt)],
      }),
    ),
  "approved-reviews",
  ["reviews"],
);
