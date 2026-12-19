import type { SVGProps } from "react";

export interface BrandMarkProps extends SVGProps<SVGSVGElement> {
  /**
   * "mark" renders the bare F>> symbol using currentColor.
   * "tile" renders the F>> symbol reversed inside a rounded Forest Green tile
   * (light mode) or Warm Cream tile (dark mode via CSS custom properties).
   */
  variant?: "mark" | "tile";
}

const MARK_F_PATH = "M8 8H56V20H21V26H36L42 32L36 38H21V56H8Z";
const MARK_CHEVRON_PATH = "M43 26H50L56 32L50 38H43L49 32Z";

/**
 * Grid-locked FestoUG F>> brand mark (64x64 geometric grid, 45-degree chevron).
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
        <rect width="64" height="64" rx="14" className="fill-primary" />
        <g
          className="fill-primary-foreground"
          transform="translate(2.6667, 2.6667) scale(0.916667)"
        >
          <path d={MARK_F_PATH} />
          <path d={MARK_CHEVRON_PATH} />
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
      <path d={MARK_F_PATH} />
      <path d={MARK_CHEVRON_PATH} />
    </svg>
  );
}

export interface BrandLockupProps extends SVGProps<SVGSVGElement> {
  "aria-label"?: string;
}

/**
 * Horizontal primary FestoUG lockup (F>> mark + custom geometric FESTOUG wordmark).
 * Uses currentColor so it adapts automatically to light and dark surfaces.
 */
export function BrandLockup({
  className,
  "aria-label": ariaLabel = "FestoUG",
  ...props
}: BrandLockupProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 260 64"
      fill="currentColor"
      role="img"
      aria-label={ariaLabel}
      className={className}
      {...props}
    >
      <g>
        <path d={MARK_F_PATH} />
        <path d={MARK_CHEVRON_PATH} />
      </g>
      <g fillRule="evenodd" transform="translate(74, 17)">
        <path transform="translate(0,0)" d="M0 0 H20 V6 H6.8 V12 H17 V18 H6.8 V30 H0 Z" />
        <path transform="translate(24.6,0)" d="M0 0 H20 V6 H6.8 V12 H17.2 V18 H6.8 V24 H20 V30 H0 Z" />
        <path
          transform="translate(49,0)"
          d="M7 0 H15.5 C19.2 0 21.5 2.3 21.5 6 V9 H14.9 V6.8 C14.9 6.1 14.4 5.7 13.7 5.7 H7.8 C7.1 5.7 6.6 6.1 6.6 6.8 V9.6 C6.6 10.4 7.1 10.9 8.1 11.2 L15.8 13.2 C19.6 14.2 21.5 16.3 21.5 19.9 V23.6 C21.5 27.6 19.1 30.2 14.8 30.2 H6.6 C2.4 30.2 0 27.7 0 23.8 V20.5 H6.6 V23.2 C6.6 24.0 7.1 24.5 7.9 24.5 H13.8 C14.5 24.5 15.0 24.0 15.0 23.2 V20.2 C15.0 19.3 14.5 18.8 13.4 18.5 L5.6 16.4 C1.9 15.4 0 13.4 0 9.9 V6.4 C0 2.4 2.5 0 7 0 Z"
        />
        <path transform="translate(74.1,0)" d="M0 0 H22 V6 H14.4 V30 H7.6 V6 H0 Z" />
        <path
          transform="translate(99.7,0)"
          d="M7.8 -0.2 H15.2 C19.9 -0.2 23 2.9 23 7.6 V22.4 C23 27.1 19.9 30.2 15.2 30.2 H7.8 C3.1 30.2 0 27.1 0 22.4 V7.6 C0 2.9 3.1 -0.2 7.8 -0.2 Z M8.4 5.7 C7.3 5.7 6.8 6.3 6.8 7.5 V22.5 C6.8 23.7 7.3 24.3 8.4 24.3 H14.6 C15.7 24.3 16.2 23.7 16.2 22.5 V7.5 C16.2 6.3 15.7 5.7 14.6 5.7 Z"
        />
        <path
          transform="translate(127.3,0)"
          d="M0 0 H6.8 V22.4 C6.8 23.7 7.4 24.3 8.6 24.3 H13.9 C15.1 24.3 15.7 23.7 15.7 22.4 V0 H22.5 V22.4 C22.5 27.1 19.4 30.2 14.7 30.2 H7.8 C3.1 30.2 0 27.1 0 22.4 Z"
        />
        <path
          transform="translate(154.2,0)"
          d="M7.8 -0.2 H15.0 C19.5 -0.2 22.4 2.7 22.4 7.2 V9.8 H15.8 V7.5 C15.8 6.3 15.2 5.7 14.1 5.7 H8.4 C7.3 5.7 6.8 6.3 6.8 7.5 V22.5 C6.8 23.7 7.3 24.3 8.4 24.3 H14.2 C15.3 24.3 15.9 23.7 15.9 22.5 V18.8 H11.4 V13.2 H22.5 V22.4 C22.5 27.1 19.5 30.2 14.8 30.2 H7.8 C3.1 30.2 0 27.1 0 22.4 V7.6 C0 2.9 3.1 -0.2 7.8 -0.2 Z"
        />
      </g>
    </svg>
  );
}
