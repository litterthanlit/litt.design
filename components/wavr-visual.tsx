"use client";

import { useEffect, useRef, useState } from "react";
import { createWavrLight, START_SECONDS, type LightPointer } from "@/lib/wavr-light";

const FRAME_MS = 1000 / 30;
// How long the device can go without a moment to spare before it gets less to draw
const STRAIN_SECONDS = 0.5;

// Wavr's light, live, over its still cover. The cover shows until the first frame
// is drawn, and stays for anyone who prefers less motion or whose device can't
// keep up.
export function WavrVisual() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
      // Without a graphics card this would slow the page down
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl) return;

    const draw = createWavrLight(gl);
    const light: LightPointer = { x: 0.5, y: 0.5, velocityX: 0, velocityY: 0, presence: 0 };
    // Where the mouse is over the picture, or null when it's away
    let mouse: { x: number; y: number } | null = null;
    let seconds = START_SECONDS;
    let last = 0;
    let frame = 0;
    let drawn = false;
    let maxDensity = 2;
    let strain = 0;

    function resize() {
      const density = Math.min(window.devicePixelRatio || 1, maxDensity);
      canvas!.width = Math.round(canvas!.clientWidth * density);
      canvas!.height = Math.round(canvas!.clientHeight * density);
      render();
    }

    function render() {
      if (!draw(seconds, light) || drawn) return;
      drawn = true;
      setLive(true);
    }

    function follow(elapsed: number) {
      if (mouse && light.presence < 0.15) Object.assign(light, mouse);
      const { x, y } = mouse ?? light;
      const pull = 1 - Math.exp(-elapsed * 20);
      const [dx, dy] = [(x - light.x) * pull, (y - light.y) * pull];
      light.x += dx;
      light.y += dy;
      light.velocityX = (dx / elapsed) * (canvas!.width / canvas!.height);
      light.velocityY = dy / elapsed;
      light.presence += ((mouse ? 1 : 0) - light.presence) * (1 - Math.exp(-elapsed * 8));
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
    resizing.observe(canvas);

    // Only animate while the picture is on screen. On a busy page several changes
    // can arrive at once, and the last one is current.
    const watching = new IntersectionObserver((changes) => {
      cancelAnimationFrame(frame);
      if (changes[changes.length - 1].isIntersecting) frame = requestAnimationFrame(tick);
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
      cancelAnimationFrame(frame);
      watching.disconnect();
      resizing.disconnect();
      listening.abort();
      setLive(false);
    }
    return stop;
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 -z-1 size-full transition-opacity duration-500 ${live ? "opacity-100" : "opacity-0"}`}
    />
  );
}
