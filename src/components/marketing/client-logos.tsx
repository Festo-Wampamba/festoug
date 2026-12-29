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
          <div className="flex items-center gap-2.5 rounded-xl px-3 py-2 -mx-3 -my-2 opacity-80 transition-[background-color,box-shadow,opacity] duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 dark:opacity-85 dark:group-hover:bg-[#F5F3EF] dark:group-hover:shadow-md dark:group-hover:ring-1 dark:group-hover:ring-white/25 dark:group-focus-visible:bg-[#F5F3EF] dark:group-focus-visible:shadow-md dark:group-focus-visible:ring-1 dark:group-focus-visible:ring-white/25">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={logo.name}
              className="h-9 w-auto max-w-[140px] object-contain grayscale transition-[filter] duration-200 group-hover:grayscale-0 group-focus-visible:grayscale-0 dark:brightness-0 dark:invert dark:group-hover:brightness-100 dark:group-hover:invert-0 dark:group-focus-visible:brightness-100 dark:group-focus-visible:invert-0 sm:h-10"
              loading="lazy"
            />
            {logo.wordmark && (
              <span className="text-sm font-medium tracking-tight text-foreground transition-colors duration-200 dark:group-hover:text-[#121214] dark:group-focus-visible:text-[#121214]">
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
                className="group inline-flex min-h-11 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                {content}
              </a>
            ) : (
              <div className="group inline-flex min-h-11 items-center rounded-xl">
                {content}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
