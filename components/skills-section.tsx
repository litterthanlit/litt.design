"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HomeRow } from "@/components/home-row";
import type { Skill } from "@/data/skills";

function InstallRow({
  command,
  name,
  repoUrl,
}: {
  command: string;
  name: string;
  repoUrl: string;
}) {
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
      await navigator.clipboard.writeText(command);
      ok = true;
    } catch {
      try {
        const input = document.createElement("textarea");
        input.value = command;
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
    <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-t border-line pt-2.5">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={
          status === "copied"
            ? `Copied ${command}`
            : `Copy install command for ${name}: ${command}`
        }
        className="group inline-flex min-w-0 cursor-pointer items-baseline gap-3 text-left"
      >
        <code className="min-w-0 break-all font-mono text-[12px] leading-[1.4] text-ink">
          {command}
        </code>
        <span className="meta shrink-0 transition-colors duration-150 ease-out group-hover:text-ink">
          {status === "copied" ? "Copied" : status === "failed" ? "Error" : "Copy"}
        </span>
      </button>

      <a
        href={repoUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="link shrink-0 text-meta"
      >
        GitHub <span aria-hidden="true">↗</span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>

      <span className="sr-only" role="status" aria-live="polite">
        {status === "copied"
          ? `Copied ${command} to clipboard.`
          : status === "failed"
            ? "Could not copy command."
            : ""}
      </span>
    </div>
  );
}

export function SkillsSection({ skills }: { skills: Skill[] }) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <HomeRow id="skills" label="Skills">
      <div className="max-w-[680px] space-y-2">
        {skills.map((skill) => {
          const isOpen = openSlug === skill.slug;
          const panelId = `skill-install-${skill.slug}`;

          return (
            <div
              key={skill.slug}
              className="overflow-hidden rounded-[12px] bg-card/60"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenSlug(isOpen ? null : skill.slug)}
                className="group flex w-full cursor-pointer items-baseline justify-between gap-4 px-4 py-3 text-left transition-colors duration-150 ease-out hover:bg-card-hover/60 active:bg-card-hover motion-reduce:transition-none"
              >
                <span className="text-body font-medium text-ink">
                  {skill.name}
                </span>
                <span
                  aria-hidden="true"
                  className="text-meta text-ink/35 transition-colors duration-150 ease-out group-hover:text-ink/70 motion-reduce:transition-none"
                >
                  {isOpen ? "−" : "+"}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    initial={reduceMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
                    }
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-3.5">
                      <p className="max-w-[560px] text-body text-muted">
                        {skill.summary}
                      </p>
                      <InstallRow
                        command={skill.install}
                        name={skill.name}
                        repoUrl={skill.repoUrl}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </HomeRow>
  );
}
