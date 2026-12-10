"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";

const STORAGE_KEY = "litt:intro-seen";
const FRAME_MS = 165;
const EXIT_MS = 260;

const FRAMES = [
  { title: "Hypher", src: "/previews/covers/hypher-site.jpg" },
  { title: "Vyo", src: "/previews/covers/vyo-landscape.jpg" },
  { title: "Wavr", src: "/previews/covers/wavr-landscape.jpg" },
  { title: "Studio OS", src: "/previews/covers/studio-os-landscape.jpg" },
  { title: "litt.md", src: "/previews/covers/litt-md-landscape.jpg" },
  { title: "litt.works", src: "/previews/covers/litt-works-landscape.jpg" },
] as const;

export function EntranceReel() {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"playing" | "exiting" | "done">("playing");

  const finish = useCallback(() => {
    setPhase((prev) => {
      if (prev !== "playing") return prev;
      try {
        sessionStorage.setItem(STORAGE_KEY, "1");
      } catch {}
      return "exiting";
    });
  }, []);

  useEffect(() => {
    if (document.documentElement.dataset.introDone === "1") {
      const id = setTimeout(() => setPhase("done"), 0);
      return () => clearTimeout(id);
    }

    const timer = setInterval(() => {
      setIndex((prev) => {
        if (prev >= FRAMES.length - 1) {
          clearInterval(timer);
          finish();
          return prev;
        }
        return prev + 1;
      });
    }, FRAME_MS);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " ") {
        clearInterval(timer);
        finish();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [finish]);

  useEffect(() => {
    if (phase !== "exiting") return;
    const id = setTimeout(() => {
      document.documentElement.dataset.introDone = "1";
      setPhase("done");
    }, EXIT_MS);
    return () => clearTimeout(id);
  }, [phase]);

  if (phase === "done") return null;

  const current = FRAMES[index];
  const step = String(index + 1).padStart(2, "0");
  const total = String(FRAMES.length).padStart(2, "0");

  return (
    <div
      role="presentation"
      onClick={finish}
      className={`entrance-reel fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-canvas px-6 transition-[clip-path] duration-[260ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        phase === "exiting"
          ? "[clip-path:inset(0_0_100%_0)]"
          : "[clip-path:inset(0_0_0_0)]"
      }`}
    >
      <div className="w-full max-w-[520px]">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-panel">
          {FRAMES.map((frame, i) => (
            <Image
              key={frame.src}
              src={frame.src}
              alt=""
              fill
              priority
              sizes="(min-width: 640px) 520px, 86vw"
              className={`object-cover ${i === index ? "opacity-100" : "opacity-0"}`}
            />
          ))}
        </div>

        <div className="mt-3 flex items-baseline justify-between">
          <span className="text-body font-medium text-ink">{current.title}</span>
          <span className="meta">
            {step} / {total}
          </span>
        </div>
      </div>
    </div>
  );
}
