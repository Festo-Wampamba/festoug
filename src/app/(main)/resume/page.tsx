import { DownloadIcon } from "@radix-ui/react-icons";
import {
  getActiveEducation,
  getActiveSkillsBlueprint,
  getActiveWorkExperience,
} from "@/lib/content";
import { CmsSkillsBlueprint } from "@/components/marketing/cms-skills-blueprint";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Resume & Skills",
  description: "Education, work history, and proof-backed technical skills of Festo Wampamba.",
};

type ResumeSearchParams = {
  skill?: string | string[] | undefined;
};

export default async function ResumePage({
  searchParams,
}: {
  searchParams: Promise<ResumeSearchParams>;
}) {
  const [education, experience, skillsBlueprint] = await Promise.all([
    getActiveEducation(),
    getActiveWorkExperience(),
    getActiveSkillsBlueprint(),
  ]);
  const { skill } = await searchParams;
  const requestedSkillId = Array.isArray(skill) ? skill[0] : skill;
  const initialSkillId = requestedSkillId && skillsBlueprint.skills.some((item) => item.id === requestedSkillId)
    ? requestedSkillId
    : null;

  return (
    <div className="space-y-12">
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-border pb-8">
        <div className="min-w-0">
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Resume</p>
          <h1 className="font-editorial mt-2 text-4xl text-foreground sm:text-6xl text-balance">
            Experience &amp; <em className="italic">verified</em> skills.
          </h1>
          <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-muted-foreground">
            Explore my work history, education and the projects where I’ve used each skill.
          </p>
        </div>
        <a
          href="/festoug.pdf"
          download
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/40"
        >
          <DownloadIcon className="size-4" aria-hidden />
          Download PDF
        </a>
      </header>

      {/* Experience leads: clients can see the work before the academic background. */}
      <section id="experience" aria-labelledby="experience-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Experience</p>
            <h2 id="experience-heading" className="font-editorial mt-1 text-3xl text-foreground sm:text-4xl">
              Work History
            </h2>
          </div>
          <p className="max-w-[30ch] text-sm leading-relaxed text-muted-foreground sm:text-right">
            Engineering roles grounded in systems that shipped.
          </p>
        </div>
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {experience.map((job) => (
            <li
              key={job.id}
              className="min-w-0 rounded-2xl border border-border/80 bg-card/80 p-5 shadow-[0_4px_12px_rgb(0_0_0_/_0.08)] backdrop-blur-xl sm:p-6"
            >
              <span className="font-mono text-xs text-primary">{job.period}</span>
              <h3 className="mt-2 text-lg font-semibold text-foreground text-balance">{job.role}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {job.organization}
                {job.location ? ` · ${job.location}` : ""}
              </p>
              {job.description && (
                <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground">
                  {job.description
                    .split("\n")
                    .map((line) => line.trim())
                    .filter(Boolean)
                    .map((line, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                        <span>{line}</span>
                      </li>
                    ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section id="education" aria-labelledby="education-heading" className="space-y-6 border-t border-border pt-10">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Education</p>
          <h2 id="education-heading" className="font-editorial mt-1 text-3xl text-foreground sm:text-4xl">
            Degrees &amp; certificates
          </h2>
        </div>
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {education.map((edu) => (
            <li
              key={edu.id}
              className="min-w-0 rounded-2xl border border-border/80 bg-card/80 p-5 shadow-[0_4px_12px_rgb(0_0_0_/_0.08)] backdrop-blur-xl sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-primary">{edu.period}</span>
                {edu.statusLabel && (
                  <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-primary">
                    {edu.statusLabel}
                  </span>
                )}
              </div>
              <h3 className="mt-2 text-lg font-semibold text-foreground text-balance">{edu.program}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">{edu.institution}</p>
              {edu.description && (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {edu.description}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* Proof-backed Skills Blueprint */}
      <section id="skills" aria-labelledby="skills-heading" className="border-t border-border pt-10">
        <div className="mb-8">
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Capabilities</p>
          <h2 id="skills-heading" className="font-editorial mt-1 text-3xl text-foreground sm:text-5xl">
            Skills &amp; <em className="italic">proofs</em>.
          </h2>
          <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
            Select any tool below to see the exact shipped projects, client systems, and roles backing it.
          </p>
        </div>
        <CmsSkillsBlueprint
          key={initialSkillId ?? "default"}
          data={skillsBlueprint}
          initialSkillId={initialSkillId}
        />
      </section>
    </div>
  );
}
