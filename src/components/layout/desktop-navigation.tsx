"use client";

import { AnimatePresence, LazyMotion, MotionConfig, domMax, m, type Transition } from "motion/react";

// The selected tab glides to its new place with a touch of bounce (an occasional,
// deliberate action); the hover pill is critically damped so it never wobbles.
const SELECT_SPRING: Transition = { type: "spring", bounce: 0.18, duration: 0.45 };
const HOVER_SPRING: Transition = { type: "spring", bounce: 0, duration: 0.3 };
// Shared layoutIds let the hover and selection pills glide between tabs, including More.
export default function NavPills({ isHovered, isActive }: { isHovered: boolean; isActive: boolean }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domMax} strict>
        <AnimatePresence>
          {isHovered && !isActive && (
            <m.span
              layoutId="nav-hover"
              aria-hidden
              className="liquid-hover absolute inset-0 rounded-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={HOVER_SPRING}
            />
          )}
        </AnimatePresence>
        {isActive && (
          <m.span layoutId="nav-active" aria-hidden className="liquid-pill absolute inset-0 rounded-full" transition={SELECT_SPRING} />
        )}
      </LazyMotion>
    </MotionConfig>
  );
}
