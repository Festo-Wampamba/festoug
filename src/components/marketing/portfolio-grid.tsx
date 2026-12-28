"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowTopRightIcon } from "@radix-ui/react-icons";
import { resolveMediaUrl } from "@/lib/media-url";
import { isHttpUrl } from "@/lib/sanitize";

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
  const categories = ["All", ...Array.from(new Set(projects.map((p) => p.category)))];

  let filtered =
    selectedCategory === "All"
      ? projects
      : projects.filter((p) => p.category === selectedCategory);

  if (limit) filtered = filtered.slice(0, limit);

  return (
    <>
      {!hideCategoryFilter && categories.length > 2 && (
        <ul className="mb-8 flex flex-wrap items-center gap-2">
          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <li key={category}>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(category)}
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
      )}

      <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((project) => {
          const imgSrc = resolveMediaUrl(project.image, "/images/project-1.jpg");
          return (
            <li
              key={project.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors duration-200 hover:border-primary/50"
            >
              <Link href={`/portfolio/${project.slug}`} className="flex flex-1 flex-col">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgSrc}
                    alt={project.title}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                  {project.status === "IN_PROGRESS" && (
                    <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur-sm">
                      In progress
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="font-mono uppercase tracking-wider">{project.category}</span>
                    {project.year && <span>{project.year}</span>}
                  </div>
                  <h3 className="mt-2 text-lg font-semibold tracking-tight text-card-foreground group-hover:text-primary transition-colors">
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

                  <div className="mt-auto flex items-center justify-between border-t border-border pt-4 text-sm font-medium">
                    <span className="inline-flex items-center gap-1 text-primary">
                      Read Case Study
                      <ArrowTopRightIcon className="size-4" aria-hidden />
                    </span>
                    {isHttpUrl(project.liveUrl) && (
                      <span
                        onClick={(e) => {
                          e.preventDefault();
                          window.open(project.liveUrl!, "_blank", "noopener,noreferrer");
                        }}
                        className="text-xs text-muted-foreground hover:text-foreground"
                      >
                        Live ↗
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
