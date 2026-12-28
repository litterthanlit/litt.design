// Packs the drawings behind Vyo's animated posters into what the homepage moves
// (lib/vyo-sheets.ts): lines and cutouts in lib/vyo-drawings.ts, captions and still
// prints in lib/vyo/. Vyo's own engines make them, so they are the ones on its posters.
//
//   node scripts/covers/vyo-sheets.mjs ../vyo
//
// The argument is a checkout of github.com/litterthanlit/vyo.

import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const { chromium } = createRequire(import.meta.url)("playwright");
const LIB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../lib");
const vyo = path.resolve(process.argv[2] ?? "../vyo");
const skill = path.join(vyo, ".cursor/skills/vyo");
const engine = (file) => fs.readFileSync(path.join(skill, "tools/lib/luminous", file), "utf8");

// The sheet shows at a third of its size here, so it needs less in it
const set = (source, name, value) => {
  const pattern = new RegExp(`\\b${name} = [\\d.]+`);
  if (!pattern.test(source)) throw new Error(`Vyo's engine no longer has ${name}`);
  return source.replace(pattern, `${name} = ${value}`);
};
const contour = set(engine("contour-motion.js"), "TOLERANCE", 0.3); // how far a line may stray, in sheet units
const collage = set(engine("collage-motion.js"), "MAX_PIECES", 5200);

const browser = await chromium.launch();
const page = await browser.newPage();
for (const content of [contour, "window.__vyoStage = { ART_HEIGHT: 900, open: (ctx, cfg, pal, paint) => paint(0) }", collage]) {
  await page.addScriptTag({ content });
}

const base64 = (bytes) => Buffer.from(bytes).toString("base64");
const drawings = {};
const captions = [];
for (const name of ["git", "redis", "express", "hypher"]) {
  const spec = JSON.parse(fs.readFileSync(path.join(skill, "collage", `${name}.json`), "utf8"));
  const { svg } = spec.figure.regions[0].subject;

  // Lines as signed bytes. A line is its face, 1 if it's red, its step up the face,
  // the steps there are, its lightness out of 100, then how many points it has and
  // where the first one is (two bytes each, low one first). The rest is the way to
  // each next point, in half sheet units.
  if (name !== "hypher") {
    const { lines, ends } = await page.evaluate((svg) => window.__vyoContour.lines(svg), svg);
    const bytes = [];
    const two = (value) => [value & 255, value >> 8];
    for (const { face, hot, i, n, tone, pts } of lines) {
      const [first, ...rest] = pts.map((point) => point.map((value) => Math.round(value * 2)));
      let [px, py] = first;
      const steps = [];
      for (const [x, y] of rest) {
        // A step too long for a byte becomes a few
        const parts = Math.ceil(Math.max(Math.abs(x - px), Math.abs(y - py)) / 127);
        for (let part = parts; part > 0; part--) {
          const step = [Math.round((x - px) / part), Math.round((y - py) / part)];
          steps.push(...step);
          px += step[0];
          py += step[1];
        }
      }
      bytes.push(face, hot, i, n, Math.round(tone * 100), ...two(steps.length / 2 + 1), ...two(first[0]), ...two(first[1]), ...steps);
    }
    drawings[name] = { ...drawings[name], ends: Object.fromEntries(Object.entries(ends).map(([face, e]) => [face, e.map((p) => p.map(Math.round))])), lines: base64(bytes) };
  }

  // Cutouts as six bytes each: where it lies, its size, its colour, and its second
  // colour with its pattern
  if (name !== "express") {
    drawings[name] = {
      ...drawings[name],
      pieces: base64(
        await page.evaluate(async ({ svg, effect }) => {
          const [W, H] = [840, 1190];
          const image = new Image();
          image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
          await image.decode();
          const pen = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d");
          pen.fillRect(0, 0, W, H);
          pen.drawImage(image, 0, 0, W, H);
          const { data } = pen.getImageData(0, 0, W, H);
          const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
          const [intensity, accent] = [new Float32Array(W * H), new Float32Array(W * H)];
          // As luminous-page.js reads a drawing on black
          for (let i = 0; i < W * H; i++) {
            const [r, g, b] = [0, 1, 2].map((k) => data[i * 4 + k] / 255);
            intensity[i] = clamp(Math.max(0.2126 * r + 0.7152 * g + 0.0722 * b, Math.max(r, g, b) * 0.74), 0, 1);
            accent[i] = clamp((r - Math.max(g, b) * 0.82) * 1.5, 0, 1);
          }
          const mulberry32 = (a) => () => {
            a = (a + 0x6d2b79f5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
          };
          const COLORS = ["#ff1061", "#ff622d", "#ffd44b", "#1dddc3", "#bbff42", "#406aff", "#cc47ff", "#fff5dc", "#a00838", "#ef1644", "#ff3923", "#ff6924", "#ffbc52", "#12103d", "#201460", "#2c1ca1", "#233bdd", "#176dff", "#18b1f5", "#5cece9", "#cefff5", "#f7ffec"];
          // The engine keeps its cutouts to itself, so note each one as it's cut,
          // then where it's put when the still is drawn
          const cut = new Map();
          const note = (pen, rand, x, y, w, h, color, detail, kind) => {
            if (!COLORS.includes(color) || !COLORS.includes(detail)) throw new Error(`New colour in Collage: ${color}, ${detail}`);
            if (!cut.has(pen.canvas)) cut.set(pen.canvas, new Map());
            cut.get(pen.canvas).set(`${x},${y}`, [COLORS.indexOf(color), COLORS.indexOf(detail) + COLORS.length * kind]);
          };
          const out = [];
          const ctx = {
            fillRect() {},
            drawImage(sheet, sx, sy, sw, sh, x, y, w, h) {
              const [color, detail] = cut.get(sheet).get(`${sx},${sy}`);
              out.push(...[((x + w / 2) / W) * 255, ((y + h / 2) / 900) * 255, Math.min(255, sw), Math.min(255, sh)].map(Math.round), color, detail);
            },
          };
          window.__vyoMovingCollage(ctx, { intensity, accent }, { seed: 7, motion: { effect } }, {}, { W, H, mulberry32, clamp }, note);
          return out;
        }, { svg, effect: spec.motion.effect }),
      ),
    };
  }
  captions.push(await caption(spec));
  console.log(name, Object.entries(drawings[name]).map(([key, value]) => `${key} ${JSON.stringify(value).length}`).join(", "));
}
// The four captions, one under another, then the still prints, at a phone or laptop's size
const strip = { width: 640, height: 220 };
fs.mkdirSync(path.join(LIB, "vyo"), { recursive: true });
await sharp({ create: { width: strip.width, height: strip.height * captions.length, channels: 3, background: "#050507" } })
  .composite(captions.map((input, i) => ({ input, left: 0, top: i * strip.height })))
  .webp({ quality: 82 })
  .toFile(path.join(LIB, "vyo/captions.webp"));
for (const print of ["vyo-riso", "shader-lab-optics", "ui-skills-alabaster"]) {
  await sharp(path.join(vyo, `site/assets/img/${print}-1600.webp`)).resize(600).webp({ quality: 60 }).toFile(path.join(LIB, `vyo/${print}.webp`));
}

// The words under the drawing, set by Vyo's stage in its own type
async function caption(spec) {
  const sheet = await browser.newPage({ viewport: { width: 840, height: 1190 }, deviceScaleFactor: 2 });
  await sheet.setContent("<style>body{margin:0}canvas{display:block;width:840px;height:1190px}</style><canvas></canvas>");
  const font = (file) => `url(data:font/${path.extname(file).slice(1)};base64,${fs.readFileSync(path.join(skill, "fonts", file), "base64")})`;
  await sheet.evaluate(async (fonts) => {
    for (const [family, source, weight] of fonts) document.fonts.add(await new FontFace(family, source, { weight }).load());
    window.__VYO_LUMINOUS_DEFER__ = true; // a still, with no playback
  }, [["Newsreader", font("newsreader-400.ttf"), "400"], ["Inter Display", font("inter-display-600.woff2"), "600"]]);
  for (const content of [engine("serif.js"), engine("stage.js")]) await sheet.addScriptTag({ content });
  const legend = spec.figure.texts.find((text) => text.role === "legend")?.text;
  await sheet.evaluate((cfg) => {
    window.__vyoStage.open(document.querySelector("canvas").getContext("2d"), cfg, { ground: "#050507", ink: "#F5F2EA" }, () => {});
  }, { product: spec.product, headline: spec.headline, legend });
  const shot = await sheet.screenshot({ clip: { x: 0, y: 900, width: 840, height: 288.75 } });
  await sheet.close();
  return sharp(shot).resize(640, 220, { fit: "fill" }).png().toBuffer();
}

await browser.close();

const out = path.join(LIB, "vyo-drawings.ts");
const type = "Record<string, { ends?: Record<string, number[][]>; lines?: string; pieces?: string }>";
fs.writeFileSync(out, `// Made by scripts/covers/vyo-sheets.mjs, which says how to read it, from Vyo's drawings\nexport const DRAWINGS: ${type} = ${JSON.stringify(drawings, null, 2)};\n`);
console.log(`wrote ${path.relative(process.cwd(), out)}: ${fs.statSync(out).size} bytes`);
