"use client";

import { useId, useState } from "react";
import { ProjectCards, type PortfolioCardProject } from "./project-cards";

interface PortfolioGridProps {
  projects: PortfolioCardProject[];
  limit?: number;
}

export function PortfolioGrid({ projects, limit }: PortfolioGridProps) {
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
      {categories.length > 2 && (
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

      <ProjectCards projects={filtered} />
    </>
  );
}
