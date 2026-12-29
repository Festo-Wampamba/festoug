import type { SVGProps } from "react";

export interface BrandMarkProps extends SVGProps<SVGSVGElement> {
  /**
   * "mark" (or "mono") renders the pure monochrome Sculpted Blade F using currentColor.
   * "tile" renders the Sculpted Blade F reversed in alabaster inside a Deep Emerald rounded tile.
   */
  variant?: "mark" | "tile" | "mono";
}

// Precision 64x64 Sculpted Blade "F" geometry (3 razor-clean cubic-Bezier shapes)
const CROWN_PATH =
  "M9 13.8 C22.5 7.4, 41.5 7.4, 55 13.8 L51.4 19.8 C39.8 14.8, 24.2 14.8, 12.6 19.8 Z";

const UPPER_STEM_PATH =
  "M20.5 23.4 C28.8 20.6, 38.2 20.6, 46.8 22.8 C38.5 24.4, 31.8 26.2, 28.4 29.0 L28.4 31.0 L20.5 34.4 Z";

const LOWER_BLADE_PATH =
  "M20.5 37.8 C24.2 34.0, 29.4 32.0, 35.8 32.0 L46.4 32.0 L43.0 38.6 L30.2 38.6 C29.0 38.6, 28.4 39.3, 28.4 40.6 L28.4 44.5 C28.4 50.8, 25.4 55.4, 20.5 58.6 Z";

// Outlined League Spartan SemiBold wide-tracked uppercase "F E S T O U G" (SIL OFL 1.1)
const WORDMARK_FESTOUG_PATH =
  "M1.3365 -17.82V0.0H4.671V-7.452H10.7595V-10.4085H4.671V-14.8635H11.232V-17.82Z M21.897 -17.82V0.0H32.94V-2.9565H25.2315V-7.4925H32.832V-10.368H25.2315V-14.8635H32.94V-17.82Z M50.4495 -18.144C47.3445 -18.144 44.6445 -16.2945 44.6445 -13.4595C44.6445 -10.5975 46.737 -9.234 49.113 -8.235C51.4755 -7.2765 52.9605 -6.453 52.9605 -4.968C52.9605 -3.672 51.9615 -2.781 50.004 -2.781C47.871 -2.781 45.684 -4.077 45.2655 -4.4145L43.551 -1.5795C43.8615 -1.2825 46.4535 0.324 49.977 0.324C53.433 0.324 56.4705 -1.404 56.4705 -4.806C56.4705 -7.8705 54.081 -9.477 51.516 -10.476C49.2885 -11.3535 48.1005 -12.0555 48.1005 -13.257C48.1005 -14.4585 49.167 -15.0795 50.8005 -15.0795C52.5015 -15.0795 53.946 -14.121 54.3645 -13.77L56.0115 -16.497C55.7145 -16.7535 53.6625 -18.144 50.4495 -18.144Z M70.416 -14.8635V0.0H73.7775V-14.8635H78.246V-17.82H65.9475V-14.8635Z M87.588 -8.9235C87.588 -3.7125 91.287 0.324 96.633 0.324C101.9115 0.324 105.651 -3.7125 105.651 -8.9235C105.651 -14.121 101.817 -18.144 96.633 -18.144C91.503 -18.144 87.588 -14.121 87.588 -8.9235ZM91.0845 -8.9235C91.0845 -12.3255 93.366 -14.9985 96.633 -14.9985C99.9 -14.9985 102.1815 -12.3255 102.1815 -8.9235C102.1815 -5.508 99.9 -2.835 96.633 -2.835C93.366 -2.835 91.0845 -5.508 91.0845 -8.9235Z M126.738 -17.82V-7.0065C126.738 -4.2795 125.253 -2.7405 123.066 -2.7405C120.8655 -2.7405 119.367 -4.2795 119.367 -7.0065V-17.82H116.019V-6.831C116.019 -2.4165 118.7865 0.324 123.066 0.324C127.332 0.324 130.086 -2.4165 130.086 -6.831V-17.82Z M149.3235 -9.8415V-7.2495H154.6155C154.44 -4.725 152.442 -2.835 149.499 -2.835C146.232 -2.835 143.9505 -5.6025 143.9505 -8.9235C143.9505 -12.231 146.232 -14.9985 149.499 -14.9985C151.6725 -14.9985 153.063 -13.9725 153.9405 -12.7035L157.0725 -14.229C155.871 -16.119 153.6165 -18.144 149.499 -18.144C144.126 -18.144 140.454 -14.0265 140.454 -8.9235C140.454 -3.807 144.126 0.324 149.499 0.324C154.7235 0.324 158.3685 -3.726 158.3685 -8.7885V-9.8415Z";

/**
 * FestoUG Sculpted Blade "F" monochrome brand mark (64x64 grid).
 */
export function BrandMark({
  variant = "mark",
  className,
  "aria-label": ariaLabel,
  ...props
}: BrandMarkProps) {
  const isDecorative = !ariaLabel;

  if (variant === "tile") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        role={isDecorative ? undefined : "img"}
        aria-hidden={isDecorative ? true : undefined}
        aria-label={ariaLabel}
        className={className}
        {...props}
      >
        <rect width="64" height="64" rx="14" fill="#145C43" />
        <g fill="#F5F3EF" transform="translate(5.76, 4.4) scale(0.82)">
          <path d={CROWN_PATH} />
          <path d={UPPER_STEM_PATH} />
          <path d={LOWER_BLADE_PATH} />
        </g>
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="currentColor"
      role={isDecorative ? undefined : "img"}
      aria-hidden={isDecorative ? true : undefined}
      aria-label={ariaLabel}
      className={className}
      {...props}
    >
      <path d={CROWN_PATH} />
      <path d={UPPER_STEM_PATH} />
      <path d={LOWER_BLADE_PATH} />
    </svg>
  );
}

export interface BrandLockupProps extends SVGProps<SVGSVGElement> {
  "aria-label"?: string;
}

/**
 * Primary horizontal FestoUG lockup: Sculpted Blade F + wide-tracked "F E S T O U G".
 * Uses currentColor so it adapts automatically to light (obsidian) and dark (alabaster) themes.
 */
export function BrandLockup({
  className,
  "aria-label": ariaLabel = "FESTOUG",
  ...props
}: BrandLockupProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 238 64"
      fill="currentColor"
      role="img"
      aria-label={ariaLabel}
      className={className}
      {...props}
    >
      <g transform="translate(0, 1) scale(0.92)">
        <path d={CROWN_PATH} />
        <path d={UPPER_STEM_PATH} />
        <path d={LOWER_BLADE_PATH} />
      </g>
      <path d={WORDMARK_FESTOUG_PATH} transform="translate(68, 41)" />
    </svg>
  );
}
