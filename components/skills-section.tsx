"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HomeRow } from "@/components/home-row";
import type { Skill } from "@/data/skills";

function CopyCommand({
  command,
  name,
  repoUrl,
}: {
  command: string;
  name: string;
  repoUrl: string;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [hasCopied, setHasCopied] = useState(false);
  const reduceMotion = useReducedMotion() ?? false;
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
    if (ok) setHasCopied(true);
    timerRef.current = setTimeout(() => setStatus("idle"), 1800);
  }

  return (
    <div className="pt-2.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={
            status === "copied"
              ? `Copied ${command}`
              : `Copy install command: ${command}`
          }
          className="group flex w-full max-w-full cursor-pointer items-center justify-between gap-4 rounded-[4px] bg-card px-3 py-1.5 text-left transition-[background-color,transform] duration-100 ease-out hover:bg-card-hover active:scale-[0.99] sm:inline-flex sm:w-auto pointer-coarse:min-h-11 motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          <code className="min-w-0 break-words font-mono text-[12px] leading-[1.4] text-ink">
            {command}
          </code>
          <span className="meta grid shrink-0 place-items-end" aria-hidden="true">
            <span
              className={`col-start-1 row-start-1 transition-[opacity,color] duration-100 ease-out group-hover:text-ink motion-reduce:transition-none ${
                status === "idle" ? "opacity-100" : "opacity-0"
              }`}
            >
              Copy
            </span>
            <span
              className={`col-start-1 row-start-1 text-ink transition-opacity duration-100 ease-out motion-reduce:transition-none ${
                status === "copied" ? "opacity-100" : "opacity-0"
              }`}
            >
              Copied
            </span>
            <span
              className={`col-start-1 row-start-1 text-ink transition-opacity duration-100 ease-out motion-reduce:transition-none ${
                status === "failed" ? "opacity-100" : "opacity-0"
              }`}
            >
              Error
            </span>
          </span>
        </button>

        <a
          href={repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="link text-meta"
        >
          GitHub <span aria-hidden="true">↗</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>

      {hasCopied && (
        <motion.p
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
          className="mt-2 text-meta text-muted"
        >
          If it helps,{" "}
          <a
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block py-0.5 text-ink underline decoration-ink/30 decoration-1 underline-offset-4 transition-[text-decoration-color] duration-150 ease-out hover:decoration-ink pointer-coarse:py-2"
          >
            star {name} on GitHub
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          .
        </motion.p>
      )}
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
      <div className="-my-2 max-w-[680px]">
        {skills.map((skill) => {
          const isOpen = openSlug === skill.slug;
          const panelId = `skill-install-${skill.slug}`;

          return (
            <div key={skill.slug}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenSlug(isOpen ? null : skill.slug)}
                className="group -mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-baseline justify-between rounded-md px-2 py-2 text-left transition-colors duration-150 ease-out hover:bg-[rgba(0,0,0,0.03)] focus-visible:outline-offset-0 active:bg-[rgba(0,0,0,0.05)] motion-reduce:transition-none"
              >
                <span className="flex items-center gap-1.5 text-body font-medium text-ink">
                  {skill.name}
                  <span
                    className={`text-muted transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none ${
                      isOpen
                        ? "translate-x-0 opacity-100"
                        : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                    }`}
                    aria-hidden="true"
                  >
                    {isOpen ? "↓" : "→"}
                  </span>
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
                    <div className="pb-4 pt-1">
                      <p className="max-w-[560px] text-body text-muted">
                        {skill.summary}
                      </p>
                      <CopyCommand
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
