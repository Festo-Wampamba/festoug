import { Suspense } from "react";
import Link from "next/link";
import { ArrowTopRightIcon } from "@radix-ui/react-icons";
import { getActiveProjects } from "@/lib/content";
import { PortfolioGrid } from "@/components/marketing/portfolio-grid";
import { GithubRepos } from "@/components/marketing/github-repos";
import { getGitHubRepos } from "@/lib/github";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Work & Case Studies",
  description: "Real software, AI platforms, and infrastructure built by Festo Wampamba — shipped work and upcoming queue.",
};

export default async function PortfolioPage() {
  const dbProjects = await getActiveProjects();

  const activeWork = dbProjects
    .filter((p) => p.status !== "QUEUED")
    .map((p) => ({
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

  const queuedWork = dbProjects.filter((p) => p.status === "QUEUED");

  return (
    <div className="space-y-8 sm:space-y-10">
      <header className="mb-8 border-b border-border pb-6 sm:mb-12 sm:pb-8">
        <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Selected Work</p>
        <h1 className="font-editorial mt-2 text-3xl leading-tight text-foreground sm:text-6xl">
          Case studies &amp; <em className="italic">shipped</em> systems.
        </h1>
        <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-muted-foreground sm:mt-4">
          Explore client projects, open-source tools, and my own products. Each case study covers the problem, the build, and the result.
        </p>
      </header>

      {activeWork.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Published case studies will appear here shortly.
        </p>
      ) : (
        <PortfolioGrid projects={activeWork} />
      )}

      {/* Compact In-Queue Strip — cleanly separated from shipped proof */}
      {queuedWork.length > 0 && (
        <section aria-labelledby="queue-heading" className="mt-16 border-t border-border pt-12">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Pipeline</p>
              <h2 id="queue-heading" className="font-editorial mt-1 text-3xl text-foreground sm:text-4xl">
                Up next / In <em className="italic">queue</em>
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">Scheduled builds currently queued for delivery</p>
          </div>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {queuedWork.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/portfolio/${item.slug}`}
                  className="flex h-full flex-col justify-between rounded-2xl border border-dashed border-border bg-card p-5 transition-colors hover:border-primary/50"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium text-foreground">
                        Queued
                      </span>
                      {item.year && <span className="font-mono">{item.year}</span>}
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-foreground">{item.title}</h3>
                    {item.description && (
                      <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
                    )}
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-primary">
                    View scope <ArrowTopRightIcon className="size-3.5" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Suspense fallback={null}>
        <RecentRepos />
      </Suspense>
    </div>
  );
}

async function RecentRepos() {
  const repos = await getGitHubRepos(6);
  if (!repos.length) return null;
  return (
    <section className="mt-16 border-t border-border pt-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Open Source</p>
          <h2 className="font-editorial mt-1 text-3xl text-foreground sm:text-4xl">
            Recent on <em className="italic">GitHub</em>
          </h2>
        </div>
        <a
          href="https://github.com/Festo-Wampamba"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          github.com/Festo-Wampamba ↗
        </a>
      </div>
      <GithubRepos repos={repos} />
    </section>
  );
}
