"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

const PULL = 0.3;
const MAX_PX = 6;
const clamp = (n: number) => Math.max(-MAX_PX, Math.min(MAX_PX, n));

// Leans its child a few pixels toward the mouse; springs back on leave (CSS transition).
// Touch and reduced-motion users get a normal, still button.
export function Magnetic({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);

  function handlePointerMove(event: PointerEvent<HTMLSpanElement>) {
    const el = ref.current;
    if (!el || event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const dx = clamp((event.clientX - (r.left + r.width / 2)) * PULL);
    const dy = clamp((event.clientY - (r.top + r.height / 2)) * PULL);
    el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  }

  function handlePointerLeave() {
    if (ref.current) ref.current.style.transform = "";
  }

  return (
    <span ref={ref} className="magnetic" onPointerMove={handlePointerMove} onPointerLeave={handlePointerLeave}>
      {children}
    </span>
  );
}
