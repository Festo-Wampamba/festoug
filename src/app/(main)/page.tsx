import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowTopRightIcon,
  DownloadIcon,
} from "@radix-ui/react-icons";
import { ServiceCard } from "@/components/marketing/service-card";
import { PortfolioGrid } from "@/components/marketing/portfolio-grid";
import { ClientLogos } from "@/components/marketing/client-logos";
import { TestimonialCarousel } from "@/components/marketing/testimonial-carousel";
import {
  getActiveClientLogos,
  getActiveProjects,
  getActiveServices,
  getActiveSkillsBlueprint,
  getActiveTestimonials,
  getFeaturedProjects,
} from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [servicesData, testimonials, featuredProjects, allProjects, logos, blueprint] =
    await Promise.all([
      getActiveServices(),
      getActiveTestimonials(),
      getFeaturedProjects(6),
      getActiveProjects(),
      getActiveClientLogos(),
      getActiveSkillsBlueprint(),
    ]);

  const shippedCount = allProjects.filter((p) => p.status === "SHIPPED").length;
  const queuedProjects = allProjects.filter((p) => p.status === "QUEUED");
  const yearsBuilding = Math.max(1, new Date().getFullYear() - 2019);

  const cards = featuredProjects.slice(0, 6).map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    category: p.category,
    status: p.status,
    clientName: p.clientName,
    year: p.year,
    techStack: p.techStack ?? [],
    summary: p.description,
    image: p.image,
    liveUrl: p.liveUrl,
  }));

  const stackStrip = blueprint.skills.slice(0, 8);

  return (
    <div>
      {/* ─── Hero (Warm Ivory / Pure Obsidian) ─── */}
      <section aria-labelledby="hero-heading" className="mx-auto max-w-[1280px] px-5 pb-14 pt-10 sm:px-8 sm:pb-20 sm:pt-14">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
              <span className="size-2 rounded-full bg-primary" aria-hidden />
              Available for select freelance projects · Kampala &amp; Remote
            </div>

            <h1
              id="hero-heading"
              className="font-editorial text-[2.75rem] leading-[1.06] text-foreground sm:text-[3.75rem] lg:text-[4.5rem]"
            >
              Software that <em className="italic text-primary">ships</em> and lasts for real businesses.
            </h1>

            <p className="mt-6 max-w-[54ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
              I&apos;m <strong className="font-medium text-foreground">Festo Wampamba</strong> — a full-stack engineer and systems administrator building web platforms, APIs, and hardened self-hosted infrastructure that teams depend on daily.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Link
                href="/portfolio"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-opacity hover:opacity-90"
              >
                View My Work
                <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
              <a
                href="/festoug.pdf"
                download
                className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/40"
              >
                <DownloadIcon className="size-4" aria-hidden />
                Download Resume
              </a>
            </div>

            {/* Real, verifiable facts only — derived from DB & GitHub history */}
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-border pt-7">
              <div>
                <dt className="text-xs text-muted-foreground">Building since</dt>
                <dd className="mt-1 font-editorial text-3xl text-foreground sm:text-4xl">
                  2019
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Shipped systems</dt>
                <dd className="mt-1 font-editorial text-3xl text-foreground sm:text-4xl">
                  {shippedCount}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Years active</dt>
                <dd className="mt-1 font-editorial text-3xl text-foreground sm:text-4xl">
                  {yearsBuilding}+
                </dd>
              </div>
            </dl>
          </div>

          {/* Portrait inside a calm obsidian arch frame (Aaron Reyes / Arjun Mehta style) */}
          <div className="relative mx-auto w-full max-w-[380px] lg:col-span-5 lg:ml-auto lg:mr-0 lg:max-w-[420px]">
            <div className="relative overflow-hidden rounded-t-full rounded-b-3xl bg-[#141416] pt-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/festo03-hero.webp"
                alt="Portrait of Festo Wampamba"
                className="aspect-[4/4.6] w-full object-cover object-top"
              />
            </div>
            <div className="mt-4 flex items-center justify-between px-1 text-xs text-muted-foreground">
              <span className="font-mono">FestoUG · Kampala, UG</span>
              <span>Self-hosted on Ubuntu VPS</span>
            </div>
          </div>
        </div>

        {/* Verified client logos strip */}
        {logos.length > 0 && (
          <div className="mt-16 border-t border-border pt-8">
            <p className="mb-4 font-mono text-xs uppercase tracking-[0.1em] text-muted-foreground">
              Teams &amp; products I have shipped for
            </p>
            <ClientLogos logos={logos} />
          </div>
        )}
      </section>

      {/* ─── Services ─── */}
      {servicesData.length > 0 && (
        <section aria-labelledby="services-heading" className="border-t border-border py-16 sm:py-20">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Services</p>
                <h2 id="services-heading" className="font-editorial mt-2 text-3xl text-foreground sm:text-5xl">
                  What I can help you <em className="italic">build</em>.
                </h2>
              </div>
              <Link href="/services" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline underline-offset-4">
                Full service breakdown <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
            </div>
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {servicesData.map((service) => (
                <li key={service.id}>
                  <ServiceCard
                    title={service.title}
                    icon={service.icon}
                    description={service.description}
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ─── Obsidian Contrast Band: Real Stack (No Percentage Bars!) ─── */}
      {stackStrip.length > 0 && (
        <section aria-labelledby="stack-heading" className="contrast-band py-16 sm:py-20">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#34D399]">
                  Production Stack
                </p>
                <h2 id="stack-heading" className="font-editorial mt-2 text-3xl text-[var(--contrast-band-foreground)] sm:text-5xl">
                  Tools backed by <em className="italic">shipped</em> work.
                </h2>
              </div>
              <Link
                href="/resume#skills"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#34D399] hover:underline underline-offset-4"
              >
                Explore all proofs <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stackStrip.map((skill) => (
                <Link
                  key={skill.id}
                  href="/resume#skills"
                  className="rounded-xl border border-[var(--contrast-band-border)] bg-[var(--contrast-band-surface)] p-4 transition-colors hover:border-[#29A87A]/60"
                >
                  <p className="text-sm font-semibold text-[var(--contrast-band-foreground)]">{skill.name}</p>
                  <p className="mt-1 font-mono text-xs text-[var(--contrast-band-muted)]">
                    {skill.sinceYear ? `Since ${skill.sinceYear}` : `${skill.proofIds.length} proof(s)`}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── Featured Case Studies ─── */}
      {cards.length > 0 && (
        <section aria-labelledby="work-heading" className="py-16 sm:py-24">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Selected Work</p>
                <h2 id="work-heading" className="font-editorial mt-2 text-3xl text-foreground sm:text-5xl">
                  Case studies &amp; <em className="italic">shipped</em> systems.
                </h2>
              </div>
              <Link href="/portfolio" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline underline-offset-4">
                View all work{queuedProjects.length > 0 ? ` (${queuedProjects.length} queued)` : ""}
                <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
            </div>
            <PortfolioGrid projects={cards} hideCategoryFilter />
          </div>
        </section>
      )}

      {/* ─── Verified Testimonials (hidden completely when 0 real rows exist) ─── */}
      {testimonials.length > 0 && (
        <section aria-labelledby="testimonials-heading" className="border-t border-border py-16 sm:py-20">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Client Feedback</p>
            <h2 id="testimonials-heading" className="font-editorial mb-8 mt-2 text-3xl text-foreground sm:text-5xl">
              Words from real <em className="italic">collaborators</em>.
            </h2>
            <TestimonialCarousel testimonials={testimonials} />
          </div>
        </section>
      )}

      {/* ─── Calm Project CTA ─── */}
      <section className="mx-auto max-w-[1280px] px-5 pt-6 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-border bg-card p-8 sm:flex-row sm:items-center sm:p-12">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Start a Conversation</p>
            <h2 className="font-editorial mt-2 text-3xl text-foreground sm:text-4xl">
              Have a project or system to <em className="italic">improve</em>?
            </h2>
            <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-muted-foreground">
              Tell me what you&apos;re building, migrating, or untangling — I reply directly from Kampala.
            </p>
          </div>
          <Link
            href="/get-started"
            className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-opacity hover:opacity-90"
          >
            Start a Project
            <ArrowTopRightIcon className="size-4" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
