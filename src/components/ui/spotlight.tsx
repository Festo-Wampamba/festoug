"use client";

import { useEffect } from "react";

const REACH_PX = 260;

// One document-level listener lights the border of every `.spotlight-card` near the
// pointer (see `.spotlight-card::after` in globals.css). Mouse and trackpad only.
export function Spotlight() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let x = -1e4;
    let y = -1e4;
    const paint = () => {
      frame = 0;
      for (const card of document.querySelectorAll<HTMLElement>(".spotlight-card")) {
        const r = card.getBoundingClientRect();
        const isNear = x > r.left - REACH_PX && x < r.right + REACH_PX && y > r.top - REACH_PX && y < r.bottom + REACH_PX;
        card.style.setProperty("--spot-o", isNear ? "1" : "0");
        if (isNear) {
          card.style.setProperty("--spot-x", `${x - r.left}px`);
          card.style.setProperty("--spot-y", `${y - r.top}px`);
        }
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const handleMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      schedule();
    };
    const handleLeave = () => {
      x = -1e4;
      y = -1e4;
      schedule();
    };
    document.addEventListener("pointermove", handleMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", handleLeave);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      document.removeEventListener("pointermove", handleMove);
      document.documentElement.removeEventListener("pointerleave", handleLeave);
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
