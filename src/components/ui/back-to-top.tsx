"use client";

import { useEffect, useState } from "react";
import { ArrowUpIcon } from "@radix-ui/react-icons";

// Appears after one screen of scrolling. Bottom-left, because the AI assistant
// launcher moves around the bottom-right corner.
export function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsVisible(window.scrollY > window.innerHeight);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  function handleClick() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    // Keyboard users land back at the start of the content, not mid-page.
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }

  return (
    <button type="button" className="back-to-top glass" data-visible={isVisible || undefined} onClick={handleClick} aria-label="Back to top">
      <ArrowUpIcon className="size-5" aria-hidden />
    </button>
  );
}
