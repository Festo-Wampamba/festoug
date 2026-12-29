"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast-provider";
import { Pencil, Plus, Trash2, X } from "lucide-react";

export interface EducationRow {
  id: string;
  institution: string;
  program: string;
  period: string;
  statusLabel: string | null;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface ExperienceRow {
  id: string;
  role: string;
  organization: string;
  location: string | null;
  period: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface SkillRow {
  id: string;
  name: string;
  layer: "apps" | "backend" | "infra";
  context: string;
  sortOrder: number;
  isActive: boolean;
  proofIds: string[];
}

export interface ProofRow {
  id: string;
  title: string;
  kind: "Product" | "Client" | "Open source" | "Role" | "Coursework";
  years: string;
  startYear: number;
  summary: string;
  liveUrl: string | null;
  codeUrl: string | null;
  projectId: string | null;
  sortOrder: number;
  isActive: boolean;
  skillIds: string[];
}

interface Props {
  initialEducation: EducationRow[];
  initialExperience: ExperienceRow[];
  initialSkills: SkillRow[];
  initialProofs: ProofRow[];
  projects: { id: string; title: string }[];
}

const INPUT =
  "w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

const LAYER_LABELS: Record<SkillRow["layer"], string> = {
  apps: "Applications",
  backend: "Backend & data",
  infra: "Infrastructure & networks",
};

type Tab = "education" | "experience" | "skills";

export function ResumeManager({
  initialEducation,
  initialExperience,
  initialSkills,
  initialProofs,
  projects,
}: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("education");

  const [education, setEducation] = useState(initialEducation);
  const [experience, setExperience] = useState(initialExperience);
  const [skills, setSkills] = useState(initialSkills);
  const [proofs, setProofs] = useState(initialProofs);

  const [saving, setSaving] = useState(false);

  // Education form
  const [eduOpen, setEduOpen] = useState(false);
  const [eduEditId, setEduEditId] = useState<string | null>(null);
  const [eduForm, setEduForm] = useState({
    institution: "",
    program: "",
    period: "",
    statusLabel: "",
    description: "",
    sortOrder: 0,
    isActive: true,
  });

  // Experience form
  const [expOpen, setExpOpen] = useState(false);
  const [expEditId, setExpEditId] = useState<string | null>(null);
  const [expForm, setExpForm] = useState({
    role: "",
    organization: "",
    location: "",
    period: "",
    description: "",
    sortOrder: 0,
    isActive: true,
  });

  // Skill form
  const [skillOpen, setSkillOpen] = useState(false);
  const [skillEditId, setSkillEditId] = useState<string | null>(null);
  const [skillForm, setSkillForm] = useState<{
    name: string;
    layer: SkillRow["layer"];
    context: string;
    sortOrder: number;
    isActive: boolean;
    proofIds: string[];
  }>({ name: "", layer: "apps", context: "", sortOrder: 0, isActive: true, proofIds: [] });

  // Proof form
  const [proofOpen, setProofOpen] = useState(false);
  const [proofEditId, setProofEditId] = useState<string | null>(null);
  const [proofForm, setProofForm] = useState<{
    title: string;
    kind: ProofRow["kind"];
    years: string;
    startYear: number;
    summary: string;
    liveUrl: string;
    codeUrl: string;
    projectId: string;
    sortOrder: number;
    isActive: boolean;
  }>({
    title: "",
    kind: "Product",
    years: "2026",
    startYear: 2026,
    summary: "",
    liveUrl: "",
    codeUrl: "",
    projectId: "",
    sortOrder: 0,
    isActive: true,
  });

  async function saveEducation(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(
        eduEditId ? `/api/admin/resume/education/${eduEditId}` : "/api/admin/resume/education",
        {
          method: eduEditId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...eduForm,
            statusLabel: eduForm.statusLabel.trim() || null,
            description: eduForm.description.trim() || null,
          }),
        }
      );
      if (!res.ok) {
        toast.error("Failed to save education entry");
        return;
      }
      const saved = (await res.json()) as EducationRow;
      setEducation((prev) =>
        eduEditId ? prev.map((r) => (r.id === saved.id ? saved : r)) : [...prev, saved]
      );
      setEduOpen(false);
      setEduEditId(null);
      toast.success(eduEditId ? "Education updated" : "Education added");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function deleteEducation(row: EducationRow) {
    if (!confirm(`Delete "${row.program}"?`)) return;
    const res = await fetch(`/api/admin/resume/education/${row.id}`, { method: "DELETE" });
    if (res.ok) {
      setEducation((prev) => prev.filter((r) => r.id !== row.id));
      toast.success("Education removed");
      router.refresh();
    }
  }

  async function saveExperience(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(
        expEditId ? `/api/admin/resume/experience/${expEditId}` : "/api/admin/resume/experience",
        {
          method: expEditId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...expForm,
            location: expForm.location.trim() || null,
            description: expForm.description.trim() || null,
          }),
        }
      );
      if (!res.ok) {
        toast.error("Failed to save work experience");
        return;
      }
      const saved = (await res.json()) as ExperienceRow;
      setExperience((prev) =>
        expEditId ? prev.map((r) => (r.id === saved.id ? saved : r)) : [...prev, saved]
      );
      setExpOpen(false);
      setExpEditId(null);
      toast.success(expEditId ? "Work experience updated" : "Work experience added");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function deleteExperience(row: ExperienceRow) {
    if (!confirm(`Delete "${row.role} at ${row.organization}"?`)) return;
    const res = await fetch(`/api/admin/resume/experience/${row.id}`, { method: "DELETE" });
    if (res.ok) {
      setExperience((prev) => prev.filter((r) => r.id !== row.id));
      toast.success("Work experience removed");
      router.refresh();
    }
  }

  async function saveSkill(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(
        skillEditId ? `/api/admin/resume/skills/${skillEditId}` : "/api/admin/resume/skills",
        {
          method: skillEditId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(skillForm),
        }
      );
      if (!res.ok) {
        toast.error("Failed to save skill");
        return;
      }
      const saved = (await res.json()) as SkillRow;
      setSkills((prev) =>
        skillEditId ? prev.map((r) => (r.id === saved.id ? saved : r)) : [...prev, saved]
      );
      setSkillOpen(false);
      setSkillEditId(null);
      toast.success(skillEditId ? "Skill updated" : "Skill added");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function deleteSkill(row: SkillRow) {
    if (!confirm(`Delete skill "${row.name}"?`)) return;
    const res = await fetch(`/api/admin/resume/skills/${row.id}`, { method: "DELETE" });
    if (res.ok) {
      setSkills((prev) => prev.filter((r) => r.id !== row.id));
      toast.success("Skill removed");
      router.refresh();
    }
  }

  async function saveProof(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(
        proofEditId ? `/api/admin/resume/proofs/${proofEditId}` : "/api/admin/resume/proofs",
        {
          method: proofEditId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...proofForm,
            startYear: Number(proofForm.startYear),
            sortOrder: Number(proofForm.sortOrder) || 0,
            liveUrl: proofForm.liveUrl.trim() || null,
            codeUrl: proofForm.codeUrl.trim() || null,
            projectId: proofForm.projectId || null,
          }),
        }
      );
      if (!res.ok) {
        toast.error("Failed to save skill proof");
        return;
      }
      const saved = (await res.json()) as ProofRow;
      setProofs((prev) =>
        proofEditId ? prev.map((r) => (r.id === saved.id ? saved : r)) : [...prev, saved]
      );
      setProofOpen(false);
      setProofEditId(null);
      toast.success(proofEditId ? "Proof updated" : "Proof added");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function deleteProof(row: ProofRow) {
    if (!confirm(`Delete proof "${row.title}"?`)) return;
    const res = await fetch(`/api/admin/resume/proofs/${row.id}`, { method: "DELETE" });
    if (res.ok) {
      setProofs((prev) => prev.filter((r) => r.id !== row.id));
      setSkills((prev) =>
        prev.map((s) => ({ ...s, proofIds: s.proofIds.filter((pid) => pid !== row.id) }))
      );
      toast.success("Proof removed");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Resume &amp; Skills CMS</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Update education, work history, and proof-backed skills directly without editing code.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {(
          [
            ["education", `Education (${education.length})`],
            ["experience", `Work History (${experience.length})`],
            ["skills", `Skills (${skills.length}) & Proofs (${proofs.length})`],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-10 rounded-full px-4 text-sm font-medium transition-colors ${
              tab === id
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* EDUCATION TAB */}
      {tab === "education" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setEduEditId(null);
                setEduForm({ institution: "", program: "", period: "", statusLabel: "In progress", description: "", sortOrder: education.length, isActive: true });
                setEduOpen(true);
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              <Plus className="size-4" /> Add Education
            </button>
          </div>

          {eduOpen && (
            <form onSubmit={saveEducation} className="rounded-2xl border border-border bg-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-foreground">{eduEditId ? "Edit Education" : "New Education Entry"}</h3>
                <button type="button" onClick={() => setEduOpen(false)} aria-label="Close"><X className="size-4" /></button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input required placeholder="Program / Degree *" value={eduForm.program} onChange={(e) => setEduForm({ ...eduForm, program: e.target.value })} className={INPUT} />
                <input required placeholder="Institution & Location *" value={eduForm.institution} onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })} className={INPUT} />
                <input required placeholder="Period (e.g. 2023 – Present) *" value={eduForm.period} onChange={(e) => setEduForm({ ...eduForm, period: e.target.value })} className={INPUT} />
                <input placeholder="Status badge (e.g. In progress, Completed)" value={eduForm.statusLabel} onChange={(e) => setEduForm({ ...eduForm, statusLabel: e.target.value })} className={INPUT} />
              </div>
              <textarea rows={3} placeholder="Description" value={eduForm.description} onChange={(e) => setEduForm({ ...eduForm, description: e.target.value })} className={INPUT} />
              <div className="flex flex-wrap items-center gap-4">
                <input type="number" value={eduForm.sortOrder} onChange={(e) => setEduForm({ ...eduForm, sortOrder: Number(e.target.value) })} className={`${INPUT} w-28`} />
                <label className="flex items-center gap-2 text-sm text-foreground">
                  <input type="checkbox" checked={eduForm.isActive} onChange={(e) => setEduForm({ ...eduForm, isActive: e.target.checked })} className="size-4 accent-primary" /> Visible
                </label>
                <button type="submit" disabled={saving} className="ml-auto inline-flex min-h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground">
                  {saving ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {education.map((row) => (
              <div key={row.id} className="flex items-start justify-between gap-4 rounded-2xl border border-border bg-card p-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-foreground">{row.program}</p>
                    {row.statusLabel && (
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">{row.statusLabel}</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">{row.institution} · {row.period}</p>
                  {row.description && <p className="mt-2 text-sm text-muted-foreground whitespace-pre-line">{row.description}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEduEditId(row.id);
                      setEduForm({
                        institution: row.institution,
                        program: row.program,
                        period: row.period,
                        statusLabel: row.statusLabel || "",
                        description: row.description || "",
                        sortOrder: row.sortOrder,
                        isActive: row.isActive,
                      });
                      setEduOpen(true);
                    }}
                    aria-label={`Edit ${row.program}`}
                    className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button type="button" onClick={() => deleteEducation(row)} aria-label={`Delete ${row.program}`} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EXPERIENCE TAB */}
      {tab === "experience" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setExpEditId(null);
                setExpForm({ role: "", organization: "", location: "", period: "", description: "", sortOrder: experience.length, isActive: true });
                setExpOpen(true);
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              <Plus className="size-4" /> Add Work Experience
            </button>
          </div>

          {expOpen && (
            <form onSubmit={saveExperience} className="rounded-2xl border border-border bg-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-foreground">{expEditId ? "Edit Role" : "New Work Experience"}</h3>
                <button type="button" onClick={() => setExpOpen(false)} aria-label="Close"><X className="size-4" /></button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input required placeholder="Role / Title *" value={expForm.role} onChange={(e) => setExpForm({ ...expForm, role: e.target.value })} className={INPUT} />
                <input required placeholder="Organization / Company *" value={expForm.organization} onChange={(e) => setExpForm({ ...expForm, organization: e.target.value })} className={INPUT} />
                <input placeholder="Location (e.g. Kampala / Remote)" value={expForm.location} onChange={(e) => setExpForm({ ...expForm, location: e.target.value })} className={INPUT} />
                <input required placeholder="Period (e.g. 2022 – Present) *" value={expForm.period} onChange={(e) => setExpForm({ ...expForm, period: e.target.value })} className={INPUT} />
              </div>
              <textarea rows={4} placeholder="Real responsibilities & verifiable outcomes (one bullet per line)…" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className={INPUT} />
              <div className="flex flex-wrap items-center gap-4">
                <input type="number" value={expForm.sortOrder} onChange={(e) => setExpForm({ ...expForm, sortOrder: Number(e.target.value) })} className={`${INPUT} w-28`} />
                <label className="flex items-center gap-2 text-sm text-foreground">
                  <input type="checkbox" checked={expForm.isActive} onChange={(e) => setExpForm({ ...expForm, isActive: e.target.checked })} className="size-4 accent-primary" /> Visible
                </label>
                <button type="submit" disabled={saving} className="ml-auto inline-flex min-h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground">
                  {saving ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {experience.map((row) => (
              <div key={row.id} className="flex items-start justify-between gap-4 rounded-2xl border border-border bg-card p-5">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{row.role}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {row.organization}{row.location ? ` · ${row.location}` : ""} · {row.period}
                  </p>
                  {row.description && <p className="mt-2 text-sm text-muted-foreground whitespace-pre-line">{row.description}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setExpEditId(row.id);
                      setExpForm({
                        role: row.role,
                        organization: row.organization,
                        location: row.location || "",
                        period: row.period,
                        description: row.description || "",
                        sortOrder: row.sortOrder,
                        isActive: row.isActive,
                      });
                      setExpOpen(true);
                    }}
                    aria-label={`Edit ${row.role}`}
                    className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button type="button" onClick={() => deleteExperience(row)} aria-label={`Delete ${row.role}`} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SKILLS & PROOFS TAB */}
      {tab === "skills" && (
        <div className="space-y-8">
          {/* Skills section */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-foreground">Skills (linked to real proofs)</h3>
              <button
                type="button"
                onClick={() => {
                  setSkillEditId(null);
                  setSkillForm({ name: "", layer: "apps", context: "", sortOrder: skills.length, isActive: true, proofIds: [] });
                  setSkillOpen(true);
                }}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
              >
                <Plus className="size-4" /> Add Skill
              </button>
            </div>

            {skillOpen && (
              <form onSubmit={saveSkill} className="rounded-2xl border border-border bg-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-foreground">{skillEditId ? "Edit Skill" : "New Skill"}</h4>
                  <button type="button" onClick={() => setSkillOpen(false)} aria-label="Close"><X className="size-4" /></button>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <input required placeholder="Skill name (e.g. Zitadel OIDC) *" value={skillForm.name} onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })} className={INPUT} />
                  <select value={skillForm.layer} onChange={(e) => setSkillForm({ ...skillForm, layer: e.target.value as SkillRow["layer"] })} className={INPUT}>
                    <option value="apps">Applications</option>
                    <option value="backend">Backend &amp; data</option>
                    <option value="infra">Infrastructure &amp; networks</option>
                  </select>
                  <input type="number" placeholder="Order" value={skillForm.sortOrder} onChange={(e) => setSkillForm({ ...skillForm, sortOrder: Number(e.target.value) })} className={INPUT} />
                </div>
                <textarea required rows={2} placeholder="How you actually use it in production *" value={skillForm.context} onChange={(e) => setSkillForm({ ...skillForm, context: e.target.value })} className={INPUT} />
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Backing Skill Proofs</p>
                  <div className="flex flex-wrap gap-2">
                    {proofs.map((p) => {
                      const checked = skillForm.proofIds.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
                            checked ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={checked}
                            onChange={() =>
                              setSkillForm((prev) => ({
                                ...prev,
                                proofIds: checked
                                  ? prev.proofIds.filter((id) => id !== p.id)
                                  : [...prev.proofIds, p.id],
                              }))
                            }
                          />
                          {p.title}
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm text-foreground">
                    <input type="checkbox" checked={skillForm.isActive} onChange={(e) => setSkillForm({ ...skillForm, isActive: e.target.checked })} className="size-4 accent-primary" /> Visible
                  </label>
                  <button type="submit" disabled={saving} className="inline-flex min-h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground">
                    {saving ? "Saving…" : "Save Skill"}
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {skills.map((row) => (
                <div key={row.id} className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{row.name}</p>
                    <p className="text-xs text-muted-foreground">{LAYER_LABELS[row.layer]} · {row.proofIds.length} proof(s)</p>
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{row.context}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSkillEditId(row.id);
                        setSkillForm({ name: row.name, layer: row.layer, context: row.context, sortOrder: row.sortOrder, isActive: row.isActive, proofIds: row.proofIds });
                        setSkillOpen(true);
                      }}
                      aria-label={`Edit ${row.name}`}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button type="button" onClick={() => deleteSkill(row)} aria-label={`Delete ${row.name}`} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Proofs section */}
          <div className="space-y-4 border-t border-border pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-foreground">Skill Proofs</h3>
              <button
                type="button"
                onClick={() => {
                  setProofEditId(null);
                  setProofForm({ title: "", kind: "Product", years: "2026", startYear: 2026, summary: "", liveUrl: "", codeUrl: "", projectId: "", sortOrder: proofs.length, isActive: true });
                  setProofOpen(true);
                }}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-secondary px-4 text-sm font-medium text-secondary-foreground"
              >
                <Plus className="size-4" /> Add Proof
              </button>
            </div>

            {proofOpen && (
              <form onSubmit={saveProof} className="rounded-2xl border border-border bg-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-foreground">{proofEditId ? "Edit Proof" : "New Skill Proof"}</h4>
                  <button type="button" onClick={() => setProofOpen(false)} aria-label="Close"><X className="size-4" /></button>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input required placeholder="Proof title *" value={proofForm.title} onChange={(e) => setProofForm({ ...proofForm, title: e.target.value })} className={INPUT} />
                  <select value={proofForm.kind} onChange={(e) => setProofForm({ ...proofForm, kind: e.target.value as ProofRow["kind"] })} className={INPUT}>
                    <option value="Product">Product</option>
                    <option value="Client">Client</option>
                    <option value="Open source">Open source</option>
                    <option value="Role">Role</option>
                    <option value="Coursework">Coursework</option>
                  </select>
                  <input required placeholder="Years label (e.g. 2024–now) *" value={proofForm.years} onChange={(e) => setProofForm({ ...proofForm, years: e.target.value })} className={INPUT} />
                  <input required type="number" placeholder="Start year *" value={proofForm.startYear} onChange={(e) => setProofForm({ ...proofForm, startYear: Number(e.target.value) })} className={INPUT} />
                  <input placeholder="Live URL" value={proofForm.liveUrl} onChange={(e) => setProofForm({ ...proofForm, liveUrl: e.target.value })} className={INPUT} />
                  <input placeholder="Source Code URL" value={proofForm.codeUrl} onChange={(e) => setProofForm({ ...proofForm, codeUrl: e.target.value })} className={INPUT} />
                </div>
                <select value={proofForm.projectId} onChange={(e) => setProofForm({ ...proofForm, projectId: e.target.value })} className={INPUT}>
                  <option value="">Optional: link to Case Study</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
                <textarea required rows={2} placeholder="Short factual summary *" value={proofForm.summary} onChange={(e) => setProofForm({ ...proofForm, summary: e.target.value })} className={INPUT} />
                <div className="flex justify-end">
                  <button type="submit" disabled={saving} className="inline-flex min-h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground">
                    {saving ? "Saving…" : "Save Proof"}
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2.5">
              {proofs.map((row) => (
                <div key={row.id} className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{row.title}</p>
                    <p className="text-xs text-muted-foreground">{row.kind} · {row.years}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{row.summary}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProofEditId(row.id);
                        setProofForm({
                          title: row.title,
                          kind: row.kind,
                          years: row.years,
                          startYear: row.startYear,
                          summary: row.summary,
                          liveUrl: row.liveUrl || "",
                          codeUrl: row.codeUrl || "",
                          projectId: row.projectId || "",
                          sortOrder: row.sortOrder,
                          isActive: row.isActive,
                        });
                        setProofOpen(true);
                      }}
                      aria-label={`Edit ${row.title}`}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button type="button" onClick={() => deleteProof(row)} aria-label={`Delete ${row.title}`} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
