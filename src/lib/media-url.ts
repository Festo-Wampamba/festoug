/**
 * Resolves a stored media path to a safe `src` value for `<img />` and `next/image`.
 * - Leaves absolute `http://` / `https://` URLs (e.g. Backblaze B2 `media.festoug.com`) untouched.
 * - Leaves root-relative `/...` paths untouched.
 * - Prefixes bare relative paths (`images/project-1.jpg`) with `/`.
 * - Rejects `javascript:` / `data:` / protocol-relative `//` values.
 */
export function resolveMediaUrl(raw: string | null | undefined, fallback = ""): string {
  const value = raw?.trim();
  if (!value) return fallback;
  if (value.startsWith("https://") || value.startsWith("http://")) return value;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.startsWith("/")) return value;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return fallback;
  return `/${value}`;
}

export function isRemoteMediaUrl(url: string): boolean {
  return url.startsWith("https://") || url.startsWith("http://");
}
