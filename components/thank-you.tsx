"use client";

import { useEffect, useRef } from "react";

// Lightness, chroma, hue
type Oklch = [number, number, number];
type Vec3 = [number, number, number];

// One square of the planet: where it sits on the canvas, and which way that
// spot on the sphere faces
type Cell = { x: number; y: number; normal: Vec3 };

// Each palette runs from the shaded side to the lit side. The first follows on
// from the contribution graph's blue.
const PALETTES: [shade: Oklch, mid: Oklch, lit: Oklch][] = [
  [[0.36, 0.16, 285], [0.58, 0.21, 262], [0.8, 0.12, 220]], // cobalt
  [[0.38, 0.18, 285], [0.62, 0.24, 310], [0.82, 0.12, 340]], // violet
  [[0.42, 0.17, 350], [0.66, 0.23, 35], [0.82, 0.17, 75]], // ember
  [[0.42, 0.09, 215], [0.7, 0.17, 160], [0.88, 0.2, 125]], // lime
];
const PALETTE_SECONDS = 12;
const COLOR_STEPS = 32;

// Mid grey reads on both the light and the dark canvas
const UNLIT = "rgb(128 128 128 / 0.4)";

const GAP = 2;
const FRAME_MS = 1000 / 30;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => value * value * (3 - 2 * value);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function mix(a: Oklch, b: Oklch, t: number): Oklch {
  // The short way round the hue wheel
  const turn = ((b[2] - a[2] + 540) % 360) - 180;
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), a[2] + turn * t];
}

function normalize([x, y, z]: Vec3): Vec3 {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

// The colours from shade to lit at this moment, as the palettes blend into each other
function colorsAt(seconds: number): string[] {
  const position = seconds / PALETTE_SECONDS;
  const from = PALETTES[Math.floor(position) % PALETTES.length];
  const to = PALETTES[(Math.floor(position) + 1) % PALETTES.length];
  const blend = smooth(position % 1);
  const [shade, mid, lit] = from.map((color, i) => mix(color, to[i], blend));
  return Array.from({ length: COLOR_STEPS + 1 }, (_, i) => {
    const t = (i / COLOR_STEPS) * 2;
    const [l, c, h] = t < 1 ? mix(shade, mid, t) : mix(mid, lit, t - 1);
    return `oklch(${l} ${c} ${h})`;
  });
}

// The sun with nobody steering it: it swings slowly from side to side, a little
// behind the planet, so there is always a shaded side
const idleLight = (seconds: number): Vec3 =>
  normalize([-Math.cos(seconds * 0.16) * 0.75, -0.7, 0.3 + Math.sin(seconds * 0.11) * 0.12]);

// The end of the homepage: a planet of contribution-graph squares rising from the
// bottom edge. It lights up as it scrolls into view, and the pointer is its sun.
export function ThankYou() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Where the pointer is on the canvas, or null when it's away
  const pointerRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cells: Cell[] = [];
    let dpr = 1;
    let pitch = 12;
    let radius = 0;
    let light = idleLight(0);
    let seconds = 0;
    let last = 0;
    let frame = 0;

    function resize() {
      const width = canvas!.clientWidth;
      const height = canvas!.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      // The contribution graph's spacing, or finer on phones so the curve still reads
      pitch = width < 600 ? 8 : 12;
      radius = width / 2;
      const columns = Math.floor(width / pitch);
      const inset = Math.floor((width - columns * pitch) / 2);
      cells = [];
      for (let y = pitch / 2; y < height + pitch; y += pitch) {
        for (let column = 0; column < columns; column++) {
          const x = inset + (column + 0.5) * pitch;
          const nx = (x - radius) / radius;
          const ny = (y - radius) / radius;
          const depth = 1 - nx * nx - ny * ny;
          if (depth >= 0) cells.push({ x, y, normal: [nx, ny, Math.sqrt(depth)] });
        }
      }
      if (still) draw(1);
    }

    // `risen` runs from 0, night, to 1, when the planet is fully in view
    function draw(risen: number) {
      const colors = colorsAt(seconds);
      const [lx, ly, lz] = normalize([light[0], light[1], light[2] - (1 - risen) * 1.6]);
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      for (const { x, y, normal: [nx, ny, nz] } of cells) {
        // Slow bands drift over the surface, so it never looks flat
        const band = Math.sin(
          3.4 * nx + 1.7 * Math.sin(2.6 * ny + seconds * 0.25) + 1.3 * Math.sin(2.9 * nz - seconds * 0.2),
        );
        const facing = smooth(clamp((nx * lx + ny * ly + nz * lz + 0.12) / 1.12));
        const level = facing * (0.82 + 0.18 * band);
        const lit = level > 0.04;
        // Whole screen pixels around the centre keep every square crisp
        const half = lit ? Math.max(1, Math.round(((pitch - GAP) / 2) * level ** 0.6 * dpr) / dpr) : 1;
        ctx!.fillStyle = lit ? colors[Math.round(level * COLOR_STEPS)] : UNLIT;
        ctx!.fillRect(x - half, y - half, half * 2, half * 2);
      }
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      if (now - last < FRAME_MS - 1) return;
      // Capped, so coming back to the tab or the page doesn't jump
      const elapsed = Math.min((now - last) / 1000, 0.1);
      last = now;
      seconds += elapsed;

      const rect = canvas!.getBoundingClientRect();
      const pointer = pointerRef.current;
      let target = idleLight(seconds);
      if (pointer) {
        // Light the spot under the pointer, or the nearest edge when it's off the planet
        const nx = (pointer.x - rect.left - radius) / radius;
        const ny = (pointer.y - rect.top - radius) / radius;
        target = normalize([nx, ny, Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny))]);
      }
      const follow = 1 - Math.exp(-elapsed * (pointer ? 7 : 1.5));
      light = normalize(light.map((value, i) => lerp(value, target[i], follow)) as Vec3);

      draw(smooth(clamp((window.innerHeight - rect.top) / rect.height)));
    }

    const resizing = new ResizeObserver(resize);
    resizing.observe(canvas);
    if (still) return () => resizing.disconnect();

    // Only animate while the planet is on screen. On a busy page several changes can
    // arrive at once, and the last one is current.
    const watching = new IntersectionObserver((changes) => {
      cancelAnimationFrame(frame);
      if (changes[changes.length - 1].isIntersecting) frame = requestAnimationFrame(tick);
    });
    watching.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      watching.disconnect();
      resizing.disconnect();
    };
  }, []);

  return (
    <section
      className="section-shell pt-20 md:pt-32"
      onPointerMove={(event) => {
        pointerRef.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerLeave={() => {
        pointerRef.current = null;
      }}
    >
      {/* The content column. From lg up, the words sit in the corner the planet curves
          away from. Below that the planet comes after them, edge to edge on phones. */}
      <div className="relative md:ml-[120px]">
        <p className="text-intro text-ink lg:absolute lg:left-0 lg:top-0">
          thank you
          <br />
          for being here
        </p>
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="-mx-5 mt-12 block aspect-[2/1] w-[calc(100%+40px)] md:mx-0 md:aspect-[9/4] md:w-full lg:mt-0 noscript:hidden"
        />
      </div>
    </section>
  );
}
