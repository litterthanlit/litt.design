"use client";

import { useEffect, useRef, useState } from "react";
import type { LiveScene, Pointer } from "@/lib/live-scene";

// The projects whose picture moves, by slug. Each scene is its own download, fetched
// when its card first comes on screen.
const SCENES: Record<string, () => Promise<LiveScene>> = {
  hypher: () => import("@/lib/hypher-handoff"),
  wavr: () => import("@/lib/wavr-clouds"),
  vyo: () => import("@/lib/vyo-sheets"),
  "data-art": () => import("@/lib/varna-galaxy"),
};

const FRAME_MS = 1000 / 30;
// How long the device can go without a moment to spare before it gets less to draw
const STRAIN_SECONDS = 0.5;

// A project's picture, live, over its still cover, or nothing for a project whose
// picture doesn't move
export function LiveCover({ project }: { project: string }) {
  const load = SCENES[project];
  return load ? <LiveCanvas load={load} /> : null;
}

// The cover shows until the first frame is drawn, and stays for anyone who prefers
// less motion or whose device can't keep up.
function LiveCanvas({ load }: { load: () => Promise<LiveScene> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let draw: ReturnType<LiveScene["createScene"]> | null = null;
    let loading = false;
    let stopped = false;
    let seconds = 0;
    let maxDensity = 1;
    let last = 0;
    let frame = 0;
    let drawn = false;
    let strain = 0;
    const pointer: Pointer = { x: 0.5, y: 0.5, presence: 0 };
    // Where the mouse is over the picture, or null when it's away
    let mouse: { x: number; y: number } | null = null;

    async function start() {
      loading = true;
      const gl = canvas!.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        powerPreference: "low-power",
        // Without a graphics card this would slow the page down
        failIfMajorPerformanceCaveat: true,
      });
      if (!gl) return stop();
      const scene = await load();
      if (stopped) return;
      draw = scene.createScene(gl);
      seconds = scene.START_SECONDS;
      maxDensity = scene.DENSITY;
      resizing.observe(canvas!);
    }

    function resize() {
      const density = Math.min(window.devicePixelRatio || 1, maxDensity);
      canvas!.width = Math.round(canvas!.clientWidth * density);
      canvas!.height = Math.round(canvas!.clientHeight * density);
      render();
    }

    function render() {
      if (!draw?.(seconds, pointer) || drawn) return;
      drawn = true;
      setLive(true);
    }

    function follow(elapsed: number) {
      if (mouse && pointer.presence < 0.05) Object.assign(pointer, mouse);
      const { x, y } = mouse ?? pointer;
      const pull = 1 - Math.exp(-elapsed * 6);
      pointer.x += (x - pointer.x) * pull;
      pointer.y += (y - pointer.y) * pull;
      pointer.presence += ((mouse ? 1 : 0) - pointer.presence) * (1 - Math.exp(-elapsed * 4));
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      // Screens refresh faster than this draws, so a device that keeps up has
      // refreshes to spare. One that doesn't is struggling, or saving its battery.
      if (now - last < FRAME_MS - 1) {
        strain = 0;
        return;
      }
      // Capped, so coming back to the tab or the page doesn't jump
      const elapsed = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (drawn) {
        seconds += elapsed;
        strain += elapsed;
      }
      if (strain > STRAIN_SECONDS) {
        // Draw fewer pixels, and if that isn't enough, go back to the cover
        if (maxDensity === 1) return stop();
        strain = 0;
        maxDensity = 1;
        resize();
      }
      follow(elapsed);
      render();
    }

    const resizing = new ResizeObserver(resize);

    // Only animate while the picture is on screen. On a busy page several changes
    // can arrive at once, and the last one is current.
    const watching = new IntersectionObserver((changes) => {
      cancelAnimationFrame(frame);
      if (!changes[changes.length - 1].isIntersecting) return;
      if (!loading) start().catch(stop);
      frame = requestAnimationFrame(tick);
    });
    watching.observe(canvas);

    const listening = new AbortController();
    const { signal } = listening;
    canvas.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse") return;
        const box = canvas.getBoundingClientRect();
        mouse = { x: (event.clientX - box.left) / box.width, y: 1 - (event.clientY - box.top) / box.height };
      },
      { signal },
    );
    canvas.addEventListener("pointerleave", () => (mouse = null), { signal });
    // The browser can take the graphics card back at any time
    canvas.addEventListener("webglcontextlost", stop, { signal });

    // Back to the cover, for good
    function stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      watching.disconnect();
      resizing.disconnect();
      listening.abort();
      setLive(false);
    }
    return stop;
  }, [load]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 -z-1 size-full transition-opacity duration-500 ${live ? "opacity-100" : "opacity-0"}`}
    />
  );
}
