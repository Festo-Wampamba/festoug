import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowTopRightIcon,
  CodeIcon,
  DownloadIcon,
  LockClosedIcon,
  PersonIcon,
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

          {/* Portrait inside a calm editorial arch frame (Aaron Reyes / Arjun Mehta style) */}
          <div className="relative mx-auto w-full max-w-[380px] lg:col-span-5 lg:ml-auto lg:mr-0 lg:max-w-[420px]">
            <div className="relative overflow-hidden rounded-t-full rounded-b-[2rem] border border-border bg-muted shadow-[0_28px_60px_-32px_rgba(0,0,0,0.3)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/festo03-hero.webp"
                alt="Portrait of Festo Wampamba"
                className="aspect-[4/4.6] w-full object-cover object-top"
              />
            </div>
            <div className="absolute -bottom-4 left-4 right-4 sm:left-auto sm:right-[-10px] sm:bottom-8 flex items-center gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-md backdrop-blur-sm">
              <span className="size-2.5 shrink-0 rounded-full bg-primary" aria-hidden />
              <div className="text-xs leading-snug">
                <p className="font-semibold text-card-foreground">Open for select builds</p>
                <p className="text-muted-foreground">Kampala, UG · Remote worldwide</p>
              </div>
            </div>
          </div>
        </div>

        {/* Verified client logos strip */}
        {logos.length > 0 && (
          <div className="mt-20 border-t border-border pt-8">
            <p className="mb-4 font-mono text-xs uppercase tracking-[0.1em] text-muted-foreground">
              Teams &amp; products I have shipped for
            </p>
            <ClientLogos logos={logos} />
          </div>
        )}
      </section>

      {/* ─── Editorial About / Engineering Philosophy Split ─── */}
      <section aria-labelledby="about-heading" className="border-t border-border py-16 sm:py-22">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <div className="contrast-band rounded-3xl p-7 sm:p-9">
              <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#34D399]">
                One Engineer · Full Ownership
              </p>
              <p className="font-editorial mt-4 text-3xl leading-[1.15] text-[var(--contrast-band-foreground)] sm:text-4xl">
                From crisp interfaces to the <em className="italic">servers</em> keeping them online.
              </p>
              <dl className="mt-8 space-y-3 border-t border-[var(--contrast-band-border)] pt-6 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--contrast-band-muted)]">Frontend &amp; UX</dt>
                  <dd className="font-mono text-xs text-[var(--contrast-band-foreground)]">Next.js · React · Tailwind</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--contrast-band-muted)]">APIs &amp; Data</dt>
                  <dd className="font-mono text-xs text-[var(--contrast-band-foreground)]">Node · Postgres · Drizzle</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--contrast-band-muted)]">Infrastructure</dt>
                  <dd className="font-mono text-xs text-[var(--contrast-band-foreground)]">Docker · Dokploy · Zero Trust</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">About Me</p>
            <h2 id="about-heading" className="font-editorial mt-2 text-3xl leading-[1.12] text-foreground sm:text-5xl">
              Engineering with clarity, building systems that <em className="italic">last</em>.
            </h2>
            <p className="mt-5 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
              I work directly with founders, teams, and growing Ugandan businesses to turn messy operational problems into dependable software — without bloated handoffs between a designer, a backend developer, and a hosting vendor.
            </p>
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div className="space-y-2 border-t border-border pt-4">
                <CodeIcon className="size-4 text-primary" aria-hidden />
                <h3 className="text-sm font-semibold text-foreground">Clean Architecture</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">Typed schemas, readable code, and maintainable deployments from day one.</p>
              </div>
              <div className="space-y-2 border-t border-border pt-4">
                <LockClosedIcon className="size-4 text-primary" aria-hidden />
                <h3 className="text-sm font-semibold text-foreground">Self-Hosted Ops</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">Hardened VPS stacks, mTLS origin pulls, SSO, and nightly encrypted backups.</p>
              </div>
              <div className="space-y-2 border-t border-border pt-4">
                <PersonIcon className="size-4 text-primary" aria-hidden />
                <h3 className="text-sm font-semibold text-foreground">Direct Delivery</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">Clear scope, staging previews before launch, and honest post-ship support.</p>
              </div>
            </div>
            <div className="mt-8">
              <Link
                href="/resume"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/40"
              >
                Read Experience &amp; Education
                <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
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

      {/* ─── How I Work (4-step editorial process strip) ─── */}
      <section aria-labelledby="process-heading" className="border-t border-border py-16 sm:py-20">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="mb-10 max-w-[52ch]">
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Process</p>
            <h2 id="process-heading" className="font-editorial mt-2 text-3xl text-foreground sm:text-5xl">
              A clear path from <em className="italic">brief</em> to production.
            </h2>
          </div>
          <ol className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: "01", title: "Scope & Audit", body: "Align on goals, users, constraints, and what actually needs to ship first." },
              { step: "02", title: "Build & Stage", body: "Ship working UI, typed APIs, and Postgres migrations onto a private staging preview." },
              { step: "03", title: "Harden & Launch", body: "Wire TLS, access rules, monitoring, backups, and zero-downtime Docker rollout." },
              { step: "04", title: "Handover & Support", body: "Clean documentation, full CMS ownership, and optional ongoing maintenance." },
            ].map((item) => (
              <li key={item.step} className="border-t border-border pt-5">
                <span className="font-editorial italic text-4xl text-primary">{item.step}</span>
                <h3 className="mt-3 text-base font-semibold text-foreground">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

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
