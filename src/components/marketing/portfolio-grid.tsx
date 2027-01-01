"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { ArrowTopRightIcon } from "@radix-ui/react-icons";
import { isHttpUrl, isRemoteMediaUrl, resolveMediaUrl } from "@/lib/media-url";

export interface PortfolioCardProject {
  id: string;
  title: string;
  slug: string;
  category: string;
  status?: "SHIPPED" | "IN_PROGRESS" | "QUEUED";
  clientName?: string | null;
  year?: string | null;
  techStack?: string[];
  summary?: string | null;
  image?: string | null;
  liveUrl?: string | null;
}

interface PortfolioGridProps {
  projects: PortfolioCardProject[];
  limit?: number;
  hideCategoryFilter?: boolean;
}

export function PortfolioGrid({ projects, limit, hideCategoryFilter }: PortfolioGridProps) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const categorySelectId = useId();
  const resultsId = useId();
  const categories = ["All", ...Array.from(new Set(projects.map((p) => p.category)))];

  let filtered =
    selectedCategory === "All"
      ? projects
      : projects.filter((p) => p.category === selectedCategory);

  if (limit) filtered = filtered.slice(0, limit);

  return (
    <>
      {!hideCategoryFilter && categories.length > 2 && (
        <div className="mb-5 md:mb-8">
          <div className="md:hidden">
            <label htmlFor={categorySelectId} className="sr-only">
              Filter projects by category
            </label>
            <select
              id={categorySelectId}
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
              aria-controls={resultsId}
              className="min-h-11 w-full rounded-xl border border-border bg-card px-3 text-sm font-medium text-card-foreground shadow-sm outline-none transition-colors focus:border-primary"
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category === "All" ? "All categories" : category}
                </option>
              ))}
            </select>
          </div>

          <ul aria-label="Filter projects by category" className="hidden flex-wrap items-center gap-2 md:flex">
            {categories.map((category) => {
              const active = selectedCategory === category;
              return (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    aria-pressed={active}
                    aria-controls={resultsId}
                    className={`min-h-10 rounded-full border px-4 text-sm font-medium transition-colors ${
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-card text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                    }`}
                  >
                    {category}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <p id={resultsId} className="sr-only" aria-live="polite" aria-atomic="true">
        {filtered.length === 0
          ? "No projects match this category."
          : `${filtered.length} ${filtered.length === 1 ? "project" : "projects"} shown.`}
      </p>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No projects match this category yet.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filtered.map((project, index) => {
            const imgSrc = resolveMediaUrl(project.image, "/images/project-1.jpg");
            const liveUrl = isHttpUrl(project.liveUrl) ? project.liveUrl!.trim() : null;
            const caseStudyHref = `/portfolio/${project.slug}`;
            return (
              <li
                key={project.id}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors duration-200 hover:border-primary/50"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                  {isRemoteMediaUrl(imgSrc) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgSrc}
                      alt={project.title}
                      className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      loading={index === 0 ? "eager" : "lazy"}
                      fetchPriority={index === 0 ? "high" : "auto"}
                      decoding="async"
                    />
                  ) : (
                    <Image
                      src={imgSrc}
                      alt={project.title}
                      fill
                      sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 640px"
                      loading={index === 0 ? "eager" : "lazy"}
                      fetchPriority={index === 0 ? "high" : "auto"}
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  )}
                  {project.status === "IN_PROGRESS" && (
                    <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur-sm">
                      In progress
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="font-mono uppercase tracking-wider">{project.category}</span>
                    {project.year && <span>{project.year}</span>}
                  </div>
                  <h3 className="mt-2 text-lg font-semibold tracking-tight text-card-foreground transition-colors group-hover:text-primary">
                    {project.title}
                  </h3>
                  {project.summary && (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {project.summary}
                    </p>
                  )}

                  {project.techStack && project.techStack.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {project.techStack.slice(0, 3).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-4 border-t border-border pt-4 text-sm font-medium">
                    <Link href={caseStudyHref} aria-label={`Read ${project.title} case study`} className="inline-flex min-h-11 items-center gap-1 text-primary after:absolute after:inset-0">
                      Read Case Study
                      <ArrowTopRightIcon className="size-4" aria-hidden />
                    </Link>
                    {liveUrl && (
                      <a
                        href={liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Visit ${project.title} live site`}
                        className="relative z-10 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center text-sm text-muted-foreground hover:text-foreground"
                      >
                        Live ↗
                      </a>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
