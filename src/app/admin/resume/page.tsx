import { asc } from "drizzle-orm";
import { withRetry } from "@/lib/db";
import {
  educationEntries,
  projects,
  skillProofLinks,
  skillProofs,
  skills,
  workExperiences,
} from "@/lib/db/schema";
import { ResumeManager } from "@/components/admin/resume-manager";

export const metadata = { title: "Admin | Resume & Skills" };
export const dynamic = "force-dynamic";

export default async function AdminResumePage() {
  const [edu, exp, skillRows, proofRows, links, projectRows] = await withRetry((db) =>
    Promise.all([
      db.select().from(educationEntries).orderBy(asc(educationEntries.sortOrder)),
      db.select().from(workExperiences).orderBy(asc(workExperiences.sortOrder)),
      db.select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.name)),
      db.select().from(skillProofs).orderBy(asc(skillProofs.sortOrder), asc(skillProofs.startYear)),
      db.select().from(skillProofLinks),
      db.select({ id: projects.id, title: projects.title }).from(projects).orderBy(asc(projects.sortOrder)),
    ])
  );

  const proofsBySkill = new Map<string, string[]>();
  const skillsByProof = new Map<string, string[]>();
  for (const l of links) {
    const p = proofsBySkill.get(l.skillId) ?? [];
    p.push(l.proofId);
    proofsBySkill.set(l.skillId, p);

    const s = skillsByProof.get(l.proofId) ?? [];
    s.push(l.skillId);
    skillsByProof.set(l.proofId, s);
  }

  return (
    <ResumeManager
      initialEducation={edu}
      initialExperience={exp}
      initialSkills={skillRows.map((s) => ({ ...s, proofIds: proofsBySkill.get(s.id) ?? [] }))}
      initialProofs={proofRows.map((p) => ({ ...p, skillIds: skillsByProof.get(p.id) ?? [] }))}
      projects={projectRows}
    />
  );
}
