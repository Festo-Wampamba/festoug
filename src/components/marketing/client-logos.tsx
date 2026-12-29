"use client";

import { resolveMediaUrl } from "@/lib/media-url";
import { isHttpUrl } from "@/lib/sanitize";

export interface ClientLogoItem {
  id: string;
  name: string;
  logoUrl: string;
  websiteUrl?: string | null;
  wordmark?: string | null;
}

export function ClientLogos({ logos }: { logos: ClientLogoItem[] }) {
  if (logos.length === 0) return null;

  return (
    <ul
      aria-label="Verified clients and collaborators"
      className="flex flex-wrap items-center justify-start gap-x-10 gap-y-6 sm:gap-x-14"
    >
      {logos.map((logo) => {
        const src = resolveMediaUrl(logo.logoUrl);
        const content = (
          <div className="group flex items-center gap-2.5 opacity-75 grayscale transition-[filter,opacity] duration-200 hover:opacity-100 hover:grayscale-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={logo.name}
              className="h-9 w-auto max-w-[140px] object-contain dark:brightness-0 dark:invert sm:h-10"
              loading="lazy"
            />
            {logo.wordmark && (
              <span className="text-sm font-medium tracking-tight text-foreground">
                {logo.wordmark}
              </span>
            )}
          </div>
        );

        return (
          <li key={logo.id}>
            {isHttpUrl(logo.websiteUrl) ? (
              <a
                href={logo.websiteUrl!}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${logo.name} website`}
                className="inline-flex min-h-11 items-center"
              >
                {content}
              </a>
            ) : (
              <div className="inline-flex min-h-11 items-center">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
