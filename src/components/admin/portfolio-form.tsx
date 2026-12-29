"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast-provider";
import { ImagePlus, Loader2 } from "lucide-react";
import { resolveMediaUrl } from "@/lib/media-url";

interface PortfolioFormProps {
  project?: {
    id: string;
    title: string;
    slug: string;
    category: string;
    status: "SHIPPED" | "IN_PROGRESS" | "QUEUED";
    clientName: string | null;
    year: string | null;
    techStack: string[];
    image: string | null;
    description: string | null;
    aim: string | null;
    impact: string | null;
    liveUrl: string | null;
    repoUrl: string | null;
    isFeatured: boolean;
    sortOrder: number;
    isActive: boolean;
  };
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

const INPUT =
  "w-full bg-card border border-input rounded-xl px-4 py-3 text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors";

export function PortfolioForm({ project }: PortfolioFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = !!project;
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState(project?.image || "");
  const [title, setTitle] = useState(project?.title || "");
  const [slug, setSlug] = useState(project?.slug || "");
  const [slugTouched, setSlugTouched] = useState(false);

  const previewSrc = (() => {
    const candidate = resolveMediaUrl(imageUrl);
    if (!candidate) return "";
    if (candidate.startsWith("/")) {
      return /^\/[a-zA-Z0-9._\-/%]+$/.test(candidate) ? candidate : "";
    }
    try {
      const parsed = new URL(candidate);
      return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
    } catch {
      return "";
    }
  })();

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        setImageUrl(data.url);
        toast.success("Image uploaded to Backblaze B2");
      } else {
        toast.error(data.error || "Upload failed");
      }
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!slugTouched && !isEdit) {
      setSlug(slugify(value));
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);

    const form = new FormData(e.currentTarget);
    const rawStack = ((form.get("techStack") as string) || "").trim();
    const techStack = rawStack
      ? rawStack
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    const data = {
      title,
      slug,
      category: (form.get("category") as string).trim(),
      status: (form.get("status") as "SHIPPED" | "IN_PROGRESS" | "QUEUED") || "SHIPPED",
      clientName: ((form.get("clientName") as string) || "").trim() || null,
      year: ((form.get("year") as string) || "").trim() || null,
      techStack,
      description: ((form.get("description") as string) || "").trim() || null,
      aim: ((form.get("aim") as string) || "").trim() || null,
      impact: ((form.get("impact") as string) || "").trim() || null,
      image: ((form.get("image") as string) || "").trim() || null,
      liveUrl: ((form.get("liveUrl") as string) || "").trim() || null,
      repoUrl: ((form.get("repoUrl") as string) || "").trim() || null,
      isFeatured: form.get("isFeatured") === "on",
      isActive: form.get("isActive") === "on",
      sortOrder: Number(form.get("sortOrder")) || 0,
    };

    try {
      const url = isEdit
        ? `/api/admin/portfolio/${project.id}`
        : "/api/admin/portfolio";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        toast.success(isEdit ? "Case study updated" : "Case study created");
        router.push("/admin/portfolio");
        router.refresh();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to save case study");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!project || !confirm(`Delete "${project.title}"? This cannot be undone.`)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/portfolio/${project.id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Case study deleted");
        router.push("/admin/portfolio");
        router.refresh();
      } else {
        toast.error("Failed to delete case study");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-foreground mb-2">Title *</label>
          <input id="title" name="title" type="text" required value={title} onChange={(e) => handleTitleChange(e.target.value)} className={INPUT} />
        </div>
        <div>
          <label htmlFor="slug" className="block text-sm font-medium text-foreground mb-2">Slug *</label>
          <input id="slug" name="slug" type="text" required value={slug} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} className={INPUT} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="status" className="block text-sm font-medium text-foreground mb-2">Project Status *</label>
          <select id="status" name="status" defaultValue={project?.status || "SHIPPED"} className={INPUT}>
            <option value="SHIPPED">Shipped (Live)</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="QUEUED">In Queue (Upcoming)</option>
          </select>
        </div>
        <div>
          <label htmlFor="category" className="block text-sm font-medium text-foreground mb-2">Category *</label>
          <input id="category" name="category" type="text" required defaultValue={project?.category || ""} placeholder="e.g. Web Platform" className={INPUT} />
        </div>
        <div>
          <label htmlFor="year" className="block text-sm font-medium text-foreground mb-2">Year</label>
          <input id="year" name="year" type="text" defaultValue={project?.year || ""} placeholder="e.g. 2026" className={INPUT} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="clientName" className="block text-sm font-medium text-foreground mb-2">Client / Organization</label>
          <input id="clientName" name="clientName" type="text" defaultValue={project?.clientName || ""} placeholder="e.g. CampusHomes Uganda" className={INPUT} />
        </div>
        <div>
          <label htmlFor="techStack" className="block text-sm font-medium text-foreground mb-2">Tech Stack (comma-separated)</label>
          <input id="techStack" name="techStack" type="text" defaultValue={(project?.techStack ?? []).join(", ")} placeholder="Next.js, PostgreSQL, Docker" className={INPUT} />
        </div>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-foreground mb-2">What It Does (Overview)</label>
        <textarea id="description" name="description" rows={4} defaultValue={project?.description || ""} placeholder="Clearly explain what the system does for its users…" className={`${INPUT} resize-y`} />
      </div>

      <div>
        <label htmlFor="aim" className="block text-sm font-medium text-foreground mb-2">Aim &amp; Problem Solved</label>
        <textarea id="aim" name="aim" rows={3} defaultValue={project?.aim || ""} placeholder="Why was this project commissioned? What problem or bottleneck did it set out to fix?" className={`${INPUT} resize-y`} />
      </div>

      <div>
        <label htmlFor="impact" className="block text-sm font-medium text-foreground mb-2">Client Impact &amp; Improvements</label>
        <textarea id="impact" name="impact" rows={3} defaultValue={project?.impact || ""} placeholder="How did this help the client? Keep it honest and verifiable (no invented percentages)." className={`${INPUT} resize-y`} />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Cover Image (Public Media)</label>
        <div className="flex items-center gap-3">
          <input name="image" type="text" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="Paste B2 URL or upload" className={INPUT} />
          <label className="shrink-0 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-secondary px-4 text-sm font-medium text-secondary-foreground cursor-pointer hover:bg-secondary/80 transition-colors">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
            {uploading ? "Uploading…" : "Upload"}
            <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" disabled={uploading} />
          </label>
          {previewSrc && (
            <div className="w-14 h-11 rounded-lg overflow-hidden border border-border shrink-0 bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewSrc} alt="Preview" className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="liveUrl" className="block text-sm font-medium text-foreground mb-2">Live URL</label>
          <input id="liveUrl" name="liveUrl" type="text" defaultValue={project?.liveUrl || ""} placeholder="https://..." className={INPUT} />
        </div>
        <div>
          <label htmlFor="repoUrl" className="block text-sm font-medium text-foreground mb-2">Repository URL</label>
          <input id="repoUrl" name="repoUrl" type="text" defaultValue={project?.repoUrl || ""} placeholder="https://github.com/..." className={INPUT} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="sortOrder" className="block text-sm font-medium text-foreground mb-2">Sort Order</label>
          <input id="sortOrder" name="sortOrder" type="number" defaultValue={project?.sortOrder ?? 0} className={INPUT} />
        </div>
        <label htmlFor="isFeatured" className="flex items-center gap-3 pt-7 text-sm text-foreground cursor-pointer">
          <input id="isFeatured" name="isFeatured" type="checkbox" defaultChecked={project?.isFeatured ?? false} className="w-4 h-4 rounded accent-primary" />
          Featured on Home
        </label>
        <label htmlFor="isActive" className="flex items-center gap-3 pt-7 text-sm text-foreground cursor-pointer">
          <input id="isActive" name="isActive" type="checkbox" defaultChecked={project?.isActive ?? true} className="w-4 h-4 rounded accent-primary" />
          Visible publicly
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center rounded-xl bg-primary px-6 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50">
          {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Case Study"}
        </button>
        {isEdit && (
          <button type="button" onClick={handleDelete} disabled={saving} className="inline-flex min-h-11 items-center rounded-xl border border-destructive/40 px-5 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50">
            Delete
          </button>
        )}
      </div>
    </form>
  );
}
