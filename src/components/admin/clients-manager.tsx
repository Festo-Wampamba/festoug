"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast-provider";
import { resolveMediaUrl } from "@/lib/media-url";
import { ImagePlus, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";

export interface ClientLogoRow {
  id: string;
  name: string;
  logoUrl: string;
  websiteUrl: string | null;
  wordmark: string | null;
  sortOrder: number;
  isActive: boolean;
}

const INPUT =
  "w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

export function ClientsManager({ initialClients }: { initialClients: ClientLogoRow[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [rows, setRows] = useState(initialClients);
  const [editing, setEditing] = useState<ClientLogoRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [wordmark, setWordmark] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const formOpen = creating || editing !== null;

  function openNew() {
    setEditing(null);
    setCreating(true);
    setName("");
    setLogoUrl("");
    setWebsiteUrl("");
    setWordmark("");
    setSortOrder(rows.length);
    setIsActive(true);
  }

  function openEdit(row: ClientLogoRow) {
    setCreating(false);
    setEditing(row);
    setName(row.name);
    setLogoUrl(row.logoUrl);
    setWebsiteUrl(row.websiteUrl || "");
    setWordmark(row.wordmark || "");
    setSortOrder(row.sortOrder);
    setIsActive(row.isActive);
  }

  function closeForm() {
    setCreating(false);
    setEditing(null);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        setLogoUrl(data.url);
        toast.success("Logo uploaded to Backblaze B2");
      } else {
        toast.error(data.error || "Upload failed");
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        logoUrl: logoUrl.trim(),
        websiteUrl: websiteUrl.trim() || null,
        wordmark: wordmark.trim() || null,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      };
      const res = await fetch(
        editing ? `/api/admin/clients/${editing.id}` : "/api/admin/clients",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error || "Failed to save client logo");
        return;
      }
      const saved = (await res.json()) as ClientLogoRow;
      setRows((prev) =>
        editing
          ? prev.map((r) => (r.id === saved.id ? saved : r))
          : [...prev, saved].sort((a, b) => a.sortOrder - b.sortOrder)
      );
      toast.success(editing ? "Client logo updated" : "Client logo added");
      closeForm();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: ClientLogoRow) {
    if (!confirm(`Remove "${row.name}" from verified client logos?`)) return;
    const res = await fetch(`/api/admin/clients/${row.id}`, { method: "DELETE" });
    if (res.ok) {
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      toast.success("Client logo removed");
      router.refresh();
    } else {
      toast.error("Failed to remove logo");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Verified Client Logos</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Only real clients and organizations you have shipped work for. Zero placeholder logos.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          <Plus className="size-4" aria-hidden /> Add Client Logo
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSave} className="rounded-2xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">
              {editing ? `Edit ${editing.name}` : "New Client Logo"}
            </h3>
            <button type="button" onClick={closeForm} aria-label="Close form" className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted">
              <X className="size-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Client Name *</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className={INPUT} placeholder="e.g. CampusHomes" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Optional Text Wordmark</label>
              <input value={wordmark} onChange={(e) => setWordmark(e.target.value)} className={INPUT} placeholder="Shown beside icon-only marks" />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Logo URL *</label>
            <div className="flex items-center gap-3">
              <input required value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} className={INPUT} placeholder="Paste B2 URL or upload PNG/WebP" />
              <label className="shrink-0 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-secondary px-4 text-sm font-medium text-secondary-foreground cursor-pointer hover:bg-secondary/80">
                {uploading ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
                Upload
                <input type="file" accept="image/*" onChange={handleUpload} className="hidden" disabled={uploading} />
              </label>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Website URL</label>
              <input value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} className={INPUT} placeholder="https://..." />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Sort Order</label>
              <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} className={INPUT} />
            </div>
            <label className="flex items-center gap-2.5 pt-7 text-sm text-foreground cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="size-4 accent-primary" />
              Visible on Home
            </label>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-50">
              {saving ? "Saving…" : editing ? "Save Changes" : "Add Logo"}
            </button>
            <button type="button" onClick={closeForm} className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-medium text-foreground hover:bg-muted">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.length === 0 ? (
          <p className="col-span-full rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No client logos added yet.
          </p>
        ) : (
          rows.map((row) => (
            <div key={row.id} className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5">
              <div className="flex h-20 items-center justify-center rounded-xl bg-muted/60 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={resolveMediaUrl(row.logoUrl)} alt={row.name} className="max-h-12 w-auto object-contain" />
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{row.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Order {row.sortOrder} · {row.isActive ? "Active" : "Hidden"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => openEdit(row)} aria-label={`Edit ${row.name}`} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
                    <Pencil className="size-4" />
                  </button>
                  <button type="button" onClick={() => handleDelete(row)} aria-label={`Delete ${row.name}`} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
