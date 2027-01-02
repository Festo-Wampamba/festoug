"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { ArrowTopRightIcon, GitHubLogoIcon } from "@radix-ui/react-icons";
import type { SkillsBlueprintData } from "@/lib/content";
import { isHttpUrl } from "@/lib/media-url";

const LAYERS = [
  { id: "apps", title: "Applications", summary: "What customers see and interact with." },
  { id: "backend", title: "Backend & data", summary: "APIs, identity, databases, and AI logic." },
  { id: "infra", title: "Infrastructure & networks", summary: "Where it runs and how it stays up." },
] as const;

type Skill = SkillsBlueprintData["skills"][number];
type Proof = SkillsBlueprintData["proofs"][number];

function ProofPanel({
  panelId,
  headingId,
  selectedSkill,
  matchingProofs,
}: {
  panelId: string;
  headingId: string;
  selectedSkill: Skill;
  matchingProofs: Proof[];
}) {
  return (
    <div
      id={panelId}
      role="region"
      aria-labelledby={headingId}
      className="min-w-0 lg:rounded-2xl lg:border lg:border-border/80 lg:bg-card/80 lg:p-6 lg:shadow-md"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-primary">
            Selected skill
          </p>
          <h3 id={headingId} className="font-editorial mt-1 text-3xl leading-tight text-foreground text-balance">
            {selectedSkill.name}
          </h3>
        </div>
        {selectedSkill.sinceYear && (
          <span className="shrink-0 pt-1 font-mono text-xs text-primary">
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
          <ul className="divide-y divide-border/70 border-y border-border/70">
            {matchingProofs.map((proof) => (
              <li key={proof.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="min-w-0 text-sm font-semibold text-foreground">{proof.title}</span>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {proof.kind} · {proof.years}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {proof.summary}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium">
                  {proof.projectSlug && (
                    <Link
                      href={`/portfolio/${proof.projectSlug}`}
                      className="inline-flex min-h-11 items-center gap-1 text-primary underline-offset-4 hover:underline"
                    >
                      Case study <ArrowTopRightIcon className="size-3.5" aria-hidden />
                    </Link>
                  )}
                  {isHttpUrl(proof.liveUrl) && (
                    <a
                      href={proof.liveUrl!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 text-muted-foreground hover:text-foreground"
                    >
                      Live ↗
                    </a>
                  )}
                  {isHttpUrl(proof.codeUrl) && (
                    <a
                      href={proof.codeUrl!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 text-muted-foreground hover:text-foreground"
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
  );
}

export function CmsSkillsBlueprint({
  data,
  initialSkillId = null,
}: {
  data: SkillsBlueprintData;
  initialSkillId?: string | null;
}) {
  const firstSkill = data.skills[0];
  const initialSelection = initialSkillId && data.skills.some((skill) => skill.id === initialSkillId)
    ? initialSkillId
    : firstSkill?.id ?? null;
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(initialSelection);

  if (!firstSkill) {
    return (
      <p className="rounded-2xl border border-border/80 bg-card/80 p-8 text-center text-sm text-muted-foreground shadow-[0_4px_12px_rgb(0_0_0_/_0.08)] backdrop-blur-xl">
        Skills and proofs will appear here shortly.
      </p>
    );
  }

  const selectedSkill = data.skills.find((skill) => skill.id === selectedSkillId) ?? firstSkill;
  const proofMap = new Map(data.proofs.map((proof) => [proof.id, proof]));
  const matchingProofs = selectedSkill.proofIds
    .map((id) => proofMap.get(id))
    .filter((proof): proof is Proof => Boolean(proof));
  const mobilePanelId = "skills-proof-panel-mobile";
  const desktopPanelId = "skills-proof-panel-desktop";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        {LAYERS.map((layer) => {
          const items = data.skills.filter((skill) => skill.layer === layer.id);
          if (items.length === 0) return null;

          return (
            <section
              key={layer.id}
              aria-labelledby={`skills-layer-${layer.id}`}
              className="rounded-2xl border border-border/80 bg-card/80 p-4 shadow-[0_4px_12px_rgb(0_0_0_/_0.08)] backdrop-blur-xl sm:p-5"
            >
              <div>
                <h3 id={`skills-layer-${layer.id}`} className="text-base font-semibold text-foreground">
                  {layer.title}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">{layer.summary}</p>
              </div>

              <div className="mt-4 divide-y divide-border/70 border-y border-border/70">
                {items.map((skill) => {
                  const active = skill.id === selectedSkill.id;
                  const proofLabel = `${skill.proofIds.length} ${skill.proofIds.length === 1 ? "proof" : "proofs"}`;

                  return (
                    <Fragment key={skill.id}>
                      <button
                        type="button"
                        aria-pressed={active}
                        aria-controls={`${mobilePanelId} ${desktopPanelId}`}
                        id={skill.id === initialSkillId ? "selected-skill" : undefined}
                        onClick={(event) => {
                          const row = event.currentTarget;
                          setSelectedSkillId(skill.id);
                          if (window.matchMedia("(max-width: 1023px)").matches) {
                            requestAnimationFrame(() => row.scrollIntoView({ block: "start" }));
                          }
                        }}
                        className={`flex min-h-14 scroll-mt-24 w-full items-center justify-between gap-4 px-3 py-3 text-left text-sm transition-[background-color,color] duration-200 motion-reduce:transition-none focus-visible:relative focus-visible:z-10 focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                          active
                            ? "bg-primary text-primary-foreground"
                            : "text-foreground hover:bg-secondary/70"
                        }`}
                      >
                        <span className="min-w-0 font-semibold break-words">{skill.name}</span>
                        <span className={`flex shrink-0 flex-col items-end gap-0.5 text-right font-mono text-[11px] sm:flex-row sm:items-center sm:gap-2 ${active ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                          {skill.sinceYear && <span className="hidden sm:inline">Since {skill.sinceYear}</span>}
                          <span>{proofLabel}</span>
                        </span>
                      </button>

                      {/* Keep the mobile proof beside the exact row that triggered it. */}
                      {active && (
                        <div className="px-1 py-4 lg:hidden">
                          <ProofPanel
                            panelId={mobilePanelId}
                            headingId="skills-proof-title-mobile"
                            selectedSkill={selectedSkill}
                            matchingProofs={matchingProofs}
                          />
                        </div>
                      )}
                    </Fragment>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <aside className="hidden lg:col-span-5 lg:block" aria-label="Selected skill proof">
        <div className="sticky top-24">
          <ProofPanel
            panelId={desktopPanelId}
            headingId="skills-proof-title-desktop"
            selectedSkill={selectedSkill}
            matchingProofs={matchingProofs}
          />
        </div>
      </aside>

      <p className="sr-only" role="status" aria-live="polite">
        {selectedSkill.name} selected. {matchingProofs.length} {matchingProofs.length === 1 ? "proof" : "proofs"} shown.
      </p>
    </div>
  );
}
