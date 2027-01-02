import { CoverImage } from "@/components/marketing/cover-image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, ArrowTopRightIcon, GitHubLogoIcon } from "@radix-ui/react-icons";
import { getProjectBySlug } from "@/lib/content";
import { resolveMediaUrl } from "@/lib/media-url";
import { isHttpUrl } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project || !project.isActive) return { title: "Case Study Not Found" };
  return {
    title: `${project.title} | Case Study`,
    description: project.description?.slice(0, 160) || `${project.title} — ${project.category}`,
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project || !project.isActive) notFound();

  const statusLabel =
    project.status === "SHIPPED"
      ? "Shipped"
      : project.status === "IN_PROGRESS"
        ? "In progress"
        : "Queued";

  return (
    <article className="max-w-4xl">
      <Link
        href="/portfolio"
        className="mb-8 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        Back to Work
      </Link>

      <header className="mb-8">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-full bg-accent px-3 py-1 text-primary">{statusLabel}</span>
          <span className="rounded-full border border-border bg-card px-3 py-1 text-muted-foreground">
            {project.category}
          </span>
          {project.year && (
            <span className="font-mono text-muted-foreground">{project.year}</span>
          )}
        </div>

        <h1 className="font-editorial text-4xl text-foreground sm:text-6xl">
          {project.title}
        </h1>

        {project.clientName && (
          <p className="mt-3 text-sm text-muted-foreground">
            Client / Context: <span className="font-medium text-foreground">{project.clientName}</span>
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {isHttpUrl(project.liveUrl) && (
            <a
              href={project.liveUrl!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90"
            >
              Visit Live Site <ArrowTopRightIcon className="size-4" aria-hidden />
            </a>
          )}
          {isHttpUrl(project.repoUrl) && (
            <a
              href={project.repoUrl!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/40"
            >
              <GitHubLogoIcon className="size-4" aria-hidden /> Source Code
            </a>
          )}
        </div>
      </header>

      {project.image && (
        <div className="mb-10 overflow-hidden rounded-3xl border border-border bg-muted">
          <CoverImage
            priority
            sizes="(max-width: 767px) calc(100vw - 76px), (max-width: 1279px) 90vw, 1200px"
            src={resolveMediaUrl(project.image)}
            alt={project.title}
            className="aspect-[16/9] w-full object-cover"
          />
        </div>
      )}

      {/* Structured Case Study Narrative */}
      <div className="space-y-6">
        {project.description && (
          <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h2 className="font-mono text-xs uppercase tracking-[0.1em] text-primary">
              01 · What It Does
            </h2>
            <p className="mt-3 max-w-[68ch] whitespace-pre-line text-base leading-relaxed text-foreground">
              {project.description}
            </p>
          </section>
        )}

        {(project.aim || project.impact) && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {project.aim && (
              <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
                <h2 className="font-mono text-xs uppercase tracking-[0.1em] text-primary">
                  02 · Aim &amp; Problem Solved
                </h2>
                <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-muted-foreground">
                  {project.aim}
                </p>
              </section>
            )}
            {project.impact && (
              <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
                <h2 className="font-mono text-xs uppercase tracking-[0.1em] text-primary">
                  03 · Client Impact &amp; Value
                </h2>
                <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-muted-foreground">
                  {project.impact}
                </p>
              </section>
            )}
          </div>
        )}

        {project.techStack && project.techStack.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h2 className="font-mono text-xs uppercase tracking-[0.1em] text-primary">
              Stack &amp; Infrastructure
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {project.techStack.map((tech) => (
                <li
                  key={tech}
                  className="rounded-full border border-border bg-muted px-3.5 py-1.5 font-mono text-xs text-foreground"
                >
                  {tech}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h2 className="font-editorial text-2xl text-foreground sm:text-3xl">
            Need something <em className="italic">similar</em>?
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Share your goals and timeline — let&apos;s plan the right solution.
          </p>
        </div>
        <Link
          href="/get-started"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background"
        >
          Discuss a project <ArrowTopRightIcon className="size-4" aria-hidden />
        </Link>
      </div>
    </article>
  );
}
