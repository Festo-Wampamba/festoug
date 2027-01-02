"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "@/lib/use-media-query";
import { useWheelDrive } from "./use-wheel-drive";
import { FestoAvatar } from "./festo-avatar";

const ChatPanel = dynamic(() => import("./chat-panel"), {
  ssr: false,
  loading: () => <span role="status" className="fixed bottom-6 right-6 z-50 rounded-xl bg-card p-3">Opening chat…</span>,
});

export function AiAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [activated, setActivated] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wheelRef = useRef<HTMLElement>(null);
  const desktop = useMediaQuery("(min-width: 1024px)");
  const sound = useWheelDrive(wheelRef, isOpen, desktop);
  const pathname = usePathname();

  function openChat() {
    setActivated(true);
    setIsOpen(true);
  }

  function closeChat() {
    setIsOpen(false);
    const trigger = launcherRef.current?.getClientRects().length
      ? launcherRef.current
      : document.getElementById("mobile-menu-trigger");
    trigger?.focus({ preventScroll: true });
  }

  useEffect(() => {
    window.addEventListener("festoug:open-chat", openChat);
    return () => window.removeEventListener("festoug:open-chat", openChat);
  }, []);

  useEffect(() => {
    if (!desktop) return;
    let frame = 0;
    const positionWheel = () => {
      const wheel = wheelRef.current;
      if (!wheel) return;
      // The route layout may stream in after the assistant first mounts.
      const body = document.querySelector(".portfolio-body");
      const footer = document.querySelector(".site-footer");
      const isCompact = window.innerWidth < 1024;
      const bodyRight = body?.getBoundingClientRect().right;
      // Let 8px of the tire sit inside the panel edge, within its empty padding.
      const right = isCompact || bodyRight == null
        ? 12
        : Math.max(12, document.documentElement.clientWidth - bodyRight - 48);
      const footerTop = footer?.getBoundingClientRect().top;
      const baseBottom = isCompact ? 12 : 16;
      const bottom = Math.min(
        Math.max(baseBottom, footerTop != null ? window.innerHeight - footerTop + 12 : baseBottom),
        Math.max(baseBottom, window.innerHeight - 168),
      );
      wheel.style.setProperty("--wheel-right", `${right}px`);
      wheel.style.setProperty("--wheel-bottom", `${bottom}px`);

    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(positionWheel);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    positionWheel();
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
    };
  }, [pathname, isOpen, desktop]);

  // Keep auth and banned screens calm and distraction-free.
  if (pathname?.startsWith("/auth") || pathname?.startsWith("/banned")) {
    return null;
  }

  const launcher = (
      <aside ref={wheelRef} className="assistant-wheel" aria-label="AI assistant access">
        <span className="assistant-mobile-label" aria-hidden="true">Festo AI</span>
        <button
          type="button"
          ref={launcherRef}
          onClick={() => { if (isOpen) closeChat(); else openChat(); }}
          className="assistant-launcher inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground transition-[background-color,transform] duration-200 hover:bg-primary/90 motion-safe:active:scale-95"
          aria-label={isOpen ? "Close Festo AI assistant" : "Open Festo AI assistant"}
          aria-expanded={isOpen}
          aria-controls={isOpen ? "festo-ai-dialog" : undefined}
          title="Festo AI assistant"
        >
          <FestoAvatar className="size-full" sizes="56px" />
        </button>
      </aside>
  );

  return (
    <>
      {activated && <ChatPanel {...sound} isOpen={isOpen} closeChat={closeChat} />}
      {launcher}
    </>
  );
}
