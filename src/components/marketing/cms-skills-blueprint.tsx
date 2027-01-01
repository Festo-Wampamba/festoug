"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowTopRightIcon, GitHubLogoIcon } from "@radix-ui/react-icons";
import type { SkillsBlueprintData } from "@/lib/content";
import { isHttpUrl } from "@/lib/media-url";

const LAYERS = [
  { id: "apps", title: "Applications", summary: "What customers see and interact with." },
  { id: "backend", title: "Backend & data", summary: "APIs, identity, databases, and AI logic." },
  { id: "infra", title: "Infrastructure & networks", summary: "Where it runs and how it stays up." },
] as const;

export function CmsSkillsBlueprint({ data }: { data: SkillsBlueprintData }) {
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(
    data.skills[0]?.id ?? null
  );

  if (data.skills.length === 0) {
    return (
      <p className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        Skills and proofs will appear here shortly.
      </p>
    );
  }

  const selectedSkill =
    data.skills.find((s) => s.id === selectedSkillId) ?? data.skills[0];
  const proofMap = new Map(data.proofs.map((p) => [p.id, p]));
  const matchingProofs = selectedSkill.proofIds
    .map((id) => proofMap.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Grouped Skills (zero percentage bars!) */}
      <div className="space-y-6 lg:col-span-7">
        {LAYERS.map((layer) => {
          const items = data.skills.filter((s) => s.layer === layer.id);
          if (items.length === 0) return null;
          return (
            <div key={layer.id} className="rounded-2xl border border-border bg-card p-6">
              <h3 className="text-base font-semibold text-foreground">{layer.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{layer.summary}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {items.map((skill) => {
                  const active = skill.id === selectedSkill.id;
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedSkillId(skill.id)}
                      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-foreground hover:border-primary/50"
                      }`}
                    >
                      <span>{skill.name}</span>
                      {skill.sinceYear && (
                        <span
                          className={`font-mono text-[11px] ${
                            active ? "text-primary-foreground/80" : "text-muted-foreground"
                          }`}
                        >
                          &apos;{String(skill.sinceYear).slice(-2)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Right: Proof Panel */}
      <aside className="lg:col-span-5">
        <div className="lg:sticky lg:top-24 rounded-2xl border border-border bg-card p-6">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-editorial text-3xl text-foreground">{selectedSkill.name}</h3>
            {selectedSkill.sinceYear && (
              <span className="font-mono text-xs text-primary">
                Since {selectedSkill.sinceYear}
              </span>
            )}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {selectedSkill.context}
          </p>

          <div className="mt-6 border-t border-border pt-5">
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground">
              Verified in ({matchingProofs.length})
            </p>
            {matchingProofs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No linked proofs yet.</p>
            ) : (
              <ul className="space-y-3">
                {matchingProofs.map((proof) => (
                  <li
                    key={proof.id}
                    className="rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">{proof.title}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {proof.kind} · {proof.years}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {proof.summary}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium">
                      {proof.projectSlug && (
                        <Link
                          href={`/portfolio/${proof.projectSlug}`}
                          className="inline-flex items-center gap-1 text-primary hover:underline underline-offset-4"
                        >
                          Case study <ArrowTopRightIcon className="size-3.5" aria-hidden />
                        </Link>
                      )}
                      {isHttpUrl(proof.liveUrl) && (
                        <a
                          href={proof.liveUrl!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                        >
                          Live ↗
                        </a>
                      )}
                      {isHttpUrl(proof.codeUrl) && (
                        <a
                          href={proof.codeUrl!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                        >
                          <GitHubLogoIcon className="size-3.5" aria-hidden /> Code
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
