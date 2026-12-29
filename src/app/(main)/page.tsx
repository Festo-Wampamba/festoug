import Link from "next/link";
import { ArrowRightIcon, ArrowTopRightIcon } from "@radix-ui/react-icons";
import { ServiceCard } from "@/components/marketing/service-card";
import { TestimonialCarousel } from "@/components/marketing/testimonial-carousel";
import { PortfolioGrid } from "@/components/marketing/portfolio-grid";
import { ClientLogos } from "@/components/marketing/client-logos";
import { EngineeringIllustration } from "@/components/marketing/engineering-illustration";
import { Magnetic } from "@/components/ui/magnetic";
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
  const [servicesData, testimonials, selectedProjects, allProjects, logos, blueprint] =
    await Promise.all([
      getActiveServices(),
      getActiveTestimonials(),
      getFeaturedProjects(4),
      getActiveProjects(),
      getActiveClientLogos(),
      getActiveSkillsBlueprint(),
    ]);

  const queuedCount = allProjects.filter((p) => p.status === "QUEUED").length;

  const projects = selectedProjects.map((p) => ({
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
    <div className="space-y-12 sm:space-y-14">
      {/* ─── Original Hero + Engineering Illustration ─── */}
      <section aria-labelledby="portfolio-intro" className="engineering-hero border-b border-border pb-10 sm:pb-12">
        <div className="engineering-hero-grid">
          <div className="min-w-0">
            <p className="page-eyebrow mb-5">Independent software engineer · Kampala</p>
            <h1
              id="portfolio-intro"
              className="portfolio-headline font-editorial max-w-[18ch] text-[2.4rem] leading-[1.06] text-foreground sm:text-[3.1rem] 2xl:text-[3.5rem]"
            >
              Software built around your <em className="italic text-primary">business</em>.
            </h1>
            <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-muted-foreground">
              I&apos;m Festo. I build web applications, backend systems, and the infrastructure that keeps them running. Clear thinking, practical solutions, and care in the details.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3 sm:gap-5">
              <Magnetic>
                <Link
                  href="/get-started"
                  className="inline-flex min-h-12 items-center justify-center gap-4 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-colors duration-200 hover:bg-primary/90 active:scale-[.98] motion-reduce:active:scale-100"
                >
                  Discuss a project
                  <ArrowTopRightIcon className="size-[18px]" aria-hidden />
                </Link>
              </Magnetic>
              <Magnetic>
                <Link
                  href="/portfolio"
                  className="inline-flex min-h-12 items-center gap-2.5 rounded-xl px-3 py-3 text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Explore my work
                  <ArrowRightIcon className="size-[18px]" aria-hidden />
                </Link>
              </Magnetic>
            </div>
            <ul aria-label="Areas of expertise" className="mt-7 flex flex-wrap gap-2">
              {["Web applications", "Backend systems", "Infrastructure"].map((item) => (
                <li
                  key={item}
                  className="rounded-md bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <EngineeringIllustration />
        </div>
      </section>

      {/* ─── Borrowed: Clean Case Studies Grid (real screenshots, Aim/Impact links) ─── */}
      {projects.length > 0 && (
        <section aria-labelledby="selected-work-heading">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 id="selected-work-heading" className="section-heading">
                Selected work
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Real client platforms, AI tools, and self-hosted systems with case studies.
              </p>
            </div>
            <Link
              href="/portfolio"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              All projects{queuedCount > 0 ? ` (${queuedCount} queued)` : ""}
              <ArrowRightIcon aria-hidden />
            </Link>
          </div>
          <PortfolioGrid projects={projects} hideCategoryFilter />
        </section>
      )}

      {/* ─── Original: Services 2×2 Grid ─── */}
      {servicesData.length > 0 && (
        <section aria-labelledby="services-heading">
          <div className="mb-6">
            <h2 id="services-heading" className="section-heading">
              How I can help
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              From the application your customers use to the systems behind it.
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {servicesData.map((service, index) => (
              <li key={service.id}>
                <ServiceCard
                  title={service.title}
                  icon={service.icon}
                  description={service.description}
                  index={index}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ─── Borrowed: Production Stack / Tools Section (proof-backed, no % bars) ─── */}
      {stackStrip.length > 0 && (
        <section
          aria-labelledby="stack-heading"
          className="contrast-band rounded-2xl border border-[var(--contrast-band-border)] p-6 sm:p-8"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#34D399]">
                Production Stack
              </p>
              <h2
                id="stack-heading"
                className="font-editorial mt-1.5 text-2xl text-[var(--contrast-band-foreground)] sm:text-3xl"
              >
                Tools backed by <em className="italic">shipped</em> work.
              </h2>
            </div>
            <Link
              href="/resume#skills"
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[#34D399] underline-offset-4 hover:underline"
            >
              Explore all proofs
              <ArrowRightIcon className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stackStrip.map((skill) => (
              <Link
                key={skill.id}
                href="/resume#skills"
                className="rounded-xl border border-[var(--contrast-band-border)] bg-[var(--contrast-band-surface)] p-4 transition-colors hover:border-[#29A87A]/60"
              >
                <p className="text-sm font-semibold text-[var(--contrast-band-foreground)]">
                  {skill.name}
                </p>
                <p className="mt-1 font-mono text-xs text-[var(--contrast-band-muted)]">
                  {skill.sinceYear ? `Since ${skill.sinceYear}` : `${skill.proofIds.length} proof(s)`}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ─── Original: Working Together Testimonials ─── */}
      {testimonials.length > 0 && (
        <section aria-labelledby="testimonials-heading">
          <h2 id="testimonials-heading" className="section-heading mb-4">
            Working together
          </h2>
          <TestimonialCarousel testimonials={testimonials} />
        </section>
      )}

      {/* ─── Original: Clients & Collaborators (CMS-driven) ─── */}
      {logos.length > 0 && (
        <section aria-labelledby="clients-heading">
          <h2 id="clients-heading" className="section-heading mb-6">
            Clients &amp; collaborators
          </h2>
          <ClientLogos logos={logos} />
        </section>
      )}

      {/* ─── Original: Calm CTA Card ─── */}
      <section className="rounded-xl bg-secondary p-6 text-secondary-foreground sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight">Have a project in mind?</h2>
        <p className="mt-2 max-w-[50ch] text-sm leading-relaxed">
          Tell me what you need to build, improve, or get working.
        </p>
        <span className="mt-4 inline-flex">
          <Magnetic>
            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center gap-3 text-sm font-semibold underline underline-offset-4"
            >
              Let&apos;s talk
              <ArrowTopRightIcon aria-hidden />
            </Link>
          </Magnetic>
        </span>
      </section>
    </div>
  );
}
