"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HomeRow } from "@/components/home-row";
import type { Skill } from "@/data/skills";

function InstallPanel({ skill }: { skill: Skill }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(skill.install);
      ok = true;
    } catch {
      try {
        const input = document.createElement("textarea");
        input.value = skill.install;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        ok = document.execCommand("copy");
        document.body.removeChild(input);
      } catch {
        ok = false;
      }
    }

    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus(ok ? "copied" : "failed");
    timerRef.current = setTimeout(() => setStatus("idle"), 1800);
  }

  return (
    <div className="mt-3 bg-panel p-4">
      <p className="max-w-[560px] text-body text-muted">{skill.summary}</p>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-t border-line pt-2.5">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={
            status === "copied"
              ? `Copied ${skill.install}`
              : `Copy install command for ${skill.name}: ${skill.install}`
          }
          className="group inline-flex min-w-0 cursor-pointer items-baseline gap-3 text-left"
        >
          <code className="min-w-0 break-all font-mono text-[12px] leading-[1.4] text-ink">
            {skill.install}
          </code>
          <span className="meta shrink-0 transition-colors duration-150 ease-out group-hover:text-ink">
            {status === "copied" ? "Copied" : status === "failed" ? "Error" : "Copy"}
          </span>
        </button>

        <a
          href={skill.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="link shrink-0 text-meta"
        >
          GitHub <span aria-hidden="true">↗</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>

        <span className="sr-only" role="status" aria-live="polite">
          {status === "copied"
            ? `Copied ${skill.install} to clipboard.`
            : status === "failed"
              ? "Could not copy command."
              : ""}
        </span>
      </div>
    </div>
  );
}

export function SkillsSection({ skills }: { skills: Skill[] }) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const activeSkill = skills.find((s) => s.slug === openSlug) ?? null;

  return (
    <HomeRow id="skills" label="Agent skills">
      <div className="max-w-[540px]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {skills.map((skill) => {
            const isOpen = openSlug === skill.slug;

            return (
              <button
                key={skill.slug}
                type="button"
                aria-expanded={isOpen}
                aria-controls="skill-install-panel"
                onClick={() => setOpenSlug(isOpen ? null : skill.slug)}
                className={`flex min-h-[76px] cursor-pointer flex-col justify-between px-3 py-2.5 text-left transition-colors duration-100 ease-out motion-reduce:transition-none ${
                  isOpen
                    ? "bg-[#0a0a0a] text-accent dark:ring-1 dark:ring-inset dark:ring-accent/50"
                    : "bg-accent-fill text-on-accent-fill hover:bg-[#0a0a0a] hover:text-accent active:bg-[#0a0a0a] active:text-accent dark:hover:ring-1 dark:hover:ring-inset dark:hover:ring-accent/50"
                }`}
              >
                <span className="text-body leading-[1.2] tracking-[-0.015em] font-normal">
                  {skill.name}
                </span>
                <span className="self-end text-meta leading-[1.2] font-normal">
                  {skill.tag}
                </span>
              </button>
            );
          })}
        </div>

        <AnimatePresence initial={false}>
          {activeSkill && (
            <motion.div
              id="skill-install-panel"
              key={activeSkill.slug}
              initial={reduceMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.15, ease: [0.16, 1, 0.3, 1] }
              }
              className="overflow-hidden"
            >
              <InstallPanel skill={activeSkill} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </HomeRow>
  );
}
