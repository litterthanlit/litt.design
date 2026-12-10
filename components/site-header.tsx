"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

export function SiteHeader() {
  const [showTooltip, setShowTooltip] = useState(false);
  const reduceMotion = useReducedMotion();

  function toggleTheme() {
    const root = document.documentElement;
    const nextDark = !root.classList.contains("dark");
    root.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem("theme", nextDark ? "dark" : "light");
    } catch {}
  }

  return (
    <header className="relative z-50" style={{ viewTransitionName: "site-header" }}>
      <div className="section-shell flex items-center justify-between py-5">
        <div
          className="relative shrink-0"
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
          onFocus={() => setShowTooltip(true)}
          onBlur={() => setShowTooltip(false)}
        >
          <Link href="/" transitionTypes={["nav-back"]} aria-label="Home" className="inline-block bg-canvas">
            {/* Animated AVIF with a WebP fallback, and a still frame under reduced motion */}
            <picture>
              <source media="(prefers-reduced-motion: reduce)" srcSet="/logo-still.webp" />
              <source type="image/avif" srcSet="/logo.avif" />
              <img
                src="/logo.webp"
                alt="litt.design"
                width={80}
                height={57}
                className="w-16 mix-blend-multiply sm:w-20 dark:invert dark:mix-blend-screen"
                fetchPriority="high"
              />
            </picture>
          </Link>

          <AnimatePresence>
            {showTooltip && (
              <motion.span
                className="absolute left-full top-1/2 ml-3 -translate-y-1/2 whitespace-nowrap border border-line bg-canvas px-3 py-1 text-[12px] text-ink"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -2 }}
                transition={{ duration: reduceMotion ? 0 : 0.14, ease: [0.16, 1, 0.3, 1] }}
              >
                frame by frame
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <nav className="flex flex-wrap items-center justify-end gap-x-2.5 gap-y-1 sm:gap-x-6">
          {/* /art, /studies and /systems/ are separate apps on this domain: plain <a>, not <Link> */}
          <a href="/art" className="link text-body">
            Art
          </a>
          <a href="/studies" className="link text-body">
            Studies
          </a>
          <a href="/systems/" className="link text-body">
            Systems
          </a>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            title="Toggle dark mode"
            className="grid size-7 cursor-pointer place-items-center text-muted transition-colors duration-100 ease-out hover:text-ink pointer-coarse:size-11 motion-reduce:transition-none"
          >
            <svg viewBox="0 0 12 12" width="12" height="12" fill="none" aria-hidden="true">
              <rect x="0.75" y="0.75" width="10.5" height="10.5" stroke="currentColor" strokeWidth="1.5" />
              <rect x="1" y="1" width="5" height="10" fill="currentColor" className="dark:translate-x-[5px]" />
            </svg>
          </button>
        </nav>
      </div>
    </header>
  );
}
