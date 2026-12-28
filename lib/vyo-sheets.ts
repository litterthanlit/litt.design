// Vyo's posters, printing themselves: three sheets on paper that take turns to change.
// On the left thin lines sink away and draw the next object (animated Contour). In the
// middle one still print slides over another in slices. On the right thousands of
// cutouts fly off and the next object flies in (animated Collage). The drawings, the
// words and the movements are Vyo's own, from github.com/litterthanlit/vyo
// (contour-motion.js and collage-motion.js), packed by scripts/covers/vyo-sheets.mjs.

import { AWAY, createProgram, type LiveScene } from "./live-scene";
import { DRAWINGS } from "./vyo-drawings";

export const START_SECONDS = 0;
export const DENSITY = 2;

// What each sheet shows, in turn. The objects appear on both dark sheets, never at once.
const CONTOURS = ["git", "redis", "express"];
const PRINTS = ["vyo-riso", "shader-lab-optics", "ui-skills-alabaster"];
const COLLAGES = ["hypher", "git", "redis"];
const CAPTIONS = ["git", "redis", "express", "hypher"]; // as they lie in captions.webp

// Every sheet changes once a round, one after another
const ROUND = 13;
const CONTOUR_AT = 0.9;
const PRINT_AT = 5.9;
const COLLAGE_AT = 7.6;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => 0.5 - Math.cos(Math.PI * clamp(x)) / 2;

// A sheet is 840 by 1190 units, as in Vyo, with the drawing above 900 and the words
// below. The card is 800 wide, 28 of it margin and 18 between the sheets.
const SHEET = [840, 1190];
const ART = 900;
const COMMON = `
uniform vec2 u_size;
uniform vec3 u_pointer;
const vec2 SHEET = vec2(840.0, 1190.0);
const float WIDE = 236.0 / 800.0;
const float NEXT = 254.0 / 800.0;
const vec3 INK_BLACK = vec3(0.0196, 0.0196, 0.0275);

// How many pixels a sheet unit takes, and where the sheet's top left corner is
float scale() { return u_size.x * WIDE / SHEET.x; }
vec2 corner(float sheet) {
  return floor(vec2(u_size.x * (0.035 + NEXT * sheet), 0.5 * (u_size.y - SHEET.y * scale())) + 0.5);
}
// The pointer in a sheet's units, y down
vec2 hand(float sheet) {
  return (vec2(u_pointer.x, 1.0 - u_pointer.y) * u_size - corner(sheet)) / scale();
}
float chance(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
`;
const PLACE = `
uniform float u_sheet;
vec4 place(vec2 p) {
  vec2 pixel = corner(u_sheet) + p * scale();
  return vec4(pixel / u_size * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}
`;

// The paper, the sheets, their words and the still prints
const TABLE_VERTEX = `
void main() {
  gl_Position = vec4(vec2(gl_VertexID << 1 & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0);
}`;

const TABLE_FRAGMENT = `${COMMON}
uniform sampler2D u_captions, u_print, u_next;
uniform vec2 u_left, u_right; // which caption, and how much of it shows
uniform float u_slide; // seconds since the prints began to change
out vec4 color;

vec3 words(vec2 at, vec2 caption) {
  float y = (at.y * SHEET.y - 900.0) / 288.75;
  vec3 ink = texture(u_captions, vec2(at.x, (caption.x + clamp(y, 0.01, 0.99)) / 4.0)).rgb;
  return y > 0.0 && y < 1.0 ? mix(INK_BLACK, ink, caption.y) : INK_BLACK;
}

vec3 print(vec2 at) {
  // Slices of uneven height, each leaving a little after another
  float row = floor(at.y * 30.0 + 0.8 * sin(at.y * 41.0));
  float gone = clamp((u_slide - 0.55 * chance(row) - 0.35 * row / 30.0) / 0.85, 0.0, 1.0);
  gone = gone * gone * (3.0 - 2.0 * gone);
  float near = (at.y * SHEET.y - hand(1.0).y) / 90.0;
  float inside = smoothstep(-60.0, 0.0, hand(1.0).x) * smoothstep(900.0, 840.0, hand(1.0).x);
  float nudge = 0.07 * (chance(row + 7.0) - 0.5) * inside * u_pointer.z * exp(-near * near);
  float x = at.x + gone;
  return x < 1.0
    ? texture(u_print, vec2(clamp(x + nudge, 0.0, 1.0), at.y)).rgb
    : texture(u_next, vec2(clamp(x - 1.0 + nudge, 0.0, 1.0), at.y)).rgb;
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y);
  color = vec4(0.953, 0.953, 0.945, 1.0);
  vec2 size = floor(SHEET * scale() + 0.5);
  for (int i = 0; i < 3; i++) {
    vec2 from = pixel - corner(float(i));
    if (i == 1 && all(greaterThan(from, vec2(-1.0))) && all(lessThan(from, size + 1.0))) color.rgb *= 0.92;
    if (any(lessThan(from, vec2(0.0))) || any(greaterThan(from, size))) continue;
    vec2 at = from / size;
    color.rgb = i == 0 ? words(at, u_left) : i == 1 ? print(at) : words(at, u_right);
  }
}`;

// One stretch of a contour line, as a soft-edged bar with round ends
const LINE_VERTEX = `${COMMON}${PLACE}
uniform highp sampler2D u_pens; // for each line: from, to, pens and light
layout(location = 0) in vec4 a_ends;
layout(location = 1) in vec3 a_along; // how far round the line it starts and ends, and which line
layout(location = 2) in vec4 a_ink; // colour and width
flat out vec4 v_ends;
flat out vec4 v_pen;
flat out vec4 v_ink;
flat out vec2 v_along;
out vec2 v_at;

// The lines part round the pointer
vec2 part(vec2 p) {
  vec2 away = p - hand(u_sheet);
  return p + away * 0.3 * u_pointer.z * exp(-dot(away, away) / 22000.0);
}

void main() {
  vec2 a = part(a_ends.xy) * scale();
  vec2 b = part(a_ends.zw) * scale();
  vec2 way = normalize(b - a + vec2(1e-4, 0.0));
  // On a small sheet a true width would all but vanish
  float half_ = 0.5 * max(a_ink.w * scale() * 1.25, 1.0) + 0.75;
  vec2 corner_ = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 at = mix(a - way * half_, b + way * half_, corner_.x) + vec2(-way.y, way.x) * half_ * (corner_.y * 2.0 - 1.0);
  v_ends = vec4(a, b);
  v_pen = texelFetch(u_pens, ivec2(int(a_along.z), 0), 0);
  v_ink = vec4(a_ink.rgb, half_);
  v_along = a_along.xy;
  v_at = at;
  gl_Position = v_pen.w > 0.004 ? place(at / scale()) : vec4(2.0, 2.0, 2.0, 1.0);
}`;

const LINE_FRAGMENT = `
flat in vec4 v_ends;
flat in vec4 v_pen;
flat in vec4 v_ink;
flat in vec2 v_along;
in vec2 v_at;
out vec4 color;
void main() {
  vec2 along = v_ends.zw - v_ends.xy;
  float t = clamp(dot(v_at - v_ends.xy, along) / max(dot(along, along), 1e-4), 0.0, 1.0);
  float u = mix(v_along.x, v_along.y, t);
  // Two pens leave the start together, one each way round
  if (v_pen.z > 1.5) u = 1.0 - abs(1.0 - 2.0 * u);
  if (u < v_pen.x || u > v_pen.y) discard;
  float light = clamp(v_ink.w - distance(v_at, v_ends.xy + along * t), 0.0, 1.0);
  color = vec4(v_ink.rgb * v_pen.w * light, 1.0);
}`;

// The cutouts. Each one works out its own way in and out.
const PIECE_VERTEX = `${COMMON}${PLACE}
layout(location = 0) in vec4 a_box;
layout(location = 1) in uvec2 a_ink;
uniform int u_way; // 0 flies, 1 wears away, 2 pulls apart
uniform bool u_leaving;
uniform float u_time;
uniform vec2 u_axis; // the long way through the drawing
out vec2 v_at;
flat out vec2 v_box;
flat out vec4 v_color;
flat out vec3 v_detail;
flat out int v_kind;

const uint COLORS[22] = uint[](
  0xff1061u, 0xff622du, 0xffd44bu, 0x1dddc3u, 0xbbff42u, 0x406affu, 0xcc47ffu, 0xfff5dcu,
  0xa00838u, 0xef1644u, 0xff3923u, 0xff6924u, 0xffbc52u,
  0x12103du, 0x201460u, 0x2c1ca1u, 0x233bddu, 0x176dffu, 0x18b1f5u, 0x5cece9u, 0xcefff5u, 0xf7ffecu);
vec3 ink(uint i) {
  return vec3(uvec3(COLORS[i] >> 16u, COLORS[i] >> 8u, COLORS[i]) & 255u) / 255.0;
}
float ease(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (10.0 + x * (6.0 * x - 15.0));
}

void main() {
  float id = float(gl_InstanceID);
  float delay = chance(id + 1.0);
  float drift = chance(id + 0.37);
  vec2 p = a_box.xy * vec2(840.0, 900.0) + (vec2(delay, drift) - 0.5) * 3.0;
  vec2 size = a_box.zw * 127.5;
  bool hot = a_ink.x >= 8u && a_ink.x <= 12u;
  bool chip = max(size.x, size.y) < 8.0;
  float along = (p.y + 840.0 - p.x) / 1740.0;
  float alpha = 1.0;
  float light = 0.0;
  float t = u_time;

  if (u_way == 0) {
    float d = u_leaving
      ? pow(max(0.0, (t - 0.24 * along - 0.08 * delay) / 1.53), 3.0)
      : 1.0 - ease((t - 0.83 * along - 0.59 * delay - (hot ? 0.45 : 0.0)) / 2.15);
    float travel = d * (1020.0 + drift * 225.0);
    p += travel * (u_leaving ? vec2(0.88, -0.88) : vec2(-0.91, 0.54 + delay * 0.36));
    if (!u_leaving) alpha = 1.0 - ease((d - 0.58) / 0.4);
    float energy = min(1.0, d * 5.0);
    size *= vec2(1.0 + energy * (chip ? 7.0 : 1.6), 1.0 - energy * 0.55);
  } else if (u_way == 1) {
    // From the bottom up on the way out, and from the top down on the way in
    float d = u_leaving
      ? ease((t - (1.0 - p.y / 900.0) * 1.1 - delay * 0.4) / 0.9)
      : 1.0 - ease((t - p.y / 900.0 - delay * 0.43) / 1.2);
    p += vec2((drift - 0.5) * 235.0 * d, u_leaving ? 180.0 * d * d : -90.0 * d * d);
    alpha = 1.0 - d;
    size *= alpha;
    if (hot) light = sin(d * 3.14159);
  } else {
    float side = dot(p - vec2(420.0, 440.0), u_axis);
    float d = u_leaving
      ? pow(clamp((t - delay * 0.27) / 1.5, 0.0, 1.0), 3.0)
      : 1.0 - ease((t - delay * 0.42) / 1.7);
    float seam = hot ? 1.0 : 1.0 - ease((abs(side) - 140.0) / 85.0);
    p += u_axis * sign(side) * d * (760.0 + delay * 160.0);
    alpha = 1.0 - min(1.0, d * 3.0) * seam;
    if (hot && !u_leaving) light = exp(-pow((t - 1.9 - p.y / 900.0) / 0.36, 2.0));
  }

  // The pointer scatters them
  vec2 away = p - hand(u_sheet);
  p += away * (0.25 + 0.9 * drift) * u_pointer.z * exp(-dot(away, away) / 9000.0);

  vec2 corner_ = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  v_at = corner_;
  v_box = size * 2.0;
  v_color = vec4(mix(ink(a_ink.x), vec3(1.0, 0.957, 0.737), 0.78 * light), alpha);
  v_detail = ink(a_ink.y % 22u);
  v_kind = int(a_ink.y / 22u);
  gl_Position = alpha > 0.0 ? place(p + (corner_ - 0.5) * max(size, vec2(1.0 / scale()))) : vec4(2.0, 2.0, 2.0, 1.0);
}`;

const PIECE_FRAGMENT = `
in vec2 v_at;
flat in vec2 v_box;
flat in vec4 v_color;
flat in vec3 v_detail;
flat in int v_kind;
out vec4 color;
void main() {
  vec2 at = v_at * v_box;
  vec2 rim = min(at, v_box - at);
  float detail = v_kind == 1 ? v_at.x
    : v_kind == 2 ? step(0.5, fract(at.y / 9.0))
    : v_kind == 3 ? step(0.34, length(fract(at / 6.0) - 0.5))
    : v_kind == 4 ? step(0.22 * min(v_box.x, v_box.y), min(rim.x, rim.y))
    : 0.0;
  color = vec4(mix(v_color.rgb, v_detail, detail) * v_color.a, v_color.a);
}`;

type Line = { face: number; hot: boolean; fine: boolean; up: number; halo: number; turn: number; head: number; tail: number };

const bytesOf = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

// A drawing's lines, as Vyo's painter prepares them, and a row of numbers for each
// stretch: its ends, how far round the line they are, the line, its colour and width
const STRETCH = 11;
function unpackLines(name: string) {
  const bytes = bytesOf(DRAWINGS[name].lines!);
  const signed = new Int8Array(bytes.buffer);
  const two = (at: number) => bytes[at] | (bytes[at + 1] << 8);
  const lines: Line[] = [];
  const stretches: number[] = [];
  for (let at = 0; at < bytes.length; ) {
    const face = signed[at];
    const hot = bytes[at + 1] === 1;
    const [step, steps, tone, count] = [bytes[at + 2], bytes[at + 3], bytes[at + 4] / 100, two(at + 5)];
    // The halo reaches past the sheet's edge, so the first point can be below zero
    const points = [[((two(at + 7) << 16) >> 16) / 2, ((two(at + 9) << 16) >> 16) / 2]];
    at += 11;
    for (let k = 1; k < count; k++, at += 2) {
      const [x, y] = points[k - 1];
      points.push([x + signed[at] / 2, y + signed[at + 1] / 2]);
    }

    const heavy = step % 4 === 0;
    const up = steps > 1 ? step / (steps - 1) : 1;
    const high = steps > 1 ? up : 0;
    const swell = Math.min(2, 1.04 ** step * (1 + 0.7 * clamp((high - 0.55) / 0.45)));
    const width = face < 0 ? 0.92 : swell * (hot ? 1.1 : 1) * (heavy ? (step || hot ? 1.6 : 1.45) : 0.92);
    const ink = face < 0 ? [0.353, 0.498, 0.69] : hot ? mixStops(RED, high) : mixStops(BLUE, high * (1 - 0.12 * (1 - tone)));

    // Where a red line begins and ends along the way the red is drawn
    let [head, tail] = [0, 1];
    if (hot) {
      const [[ax, ay], [bx, by]] = DRAWINGS[name].ends![face];
      const along = points.map(([x, y]) => ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
      head = Math.max(0, Math.min(...along));
      tail = Math.min(1, Math.max(...along));
    }

    const lengths = points.slice(1).map(([x, y], k) => Math.hypot(x - points[k][0], y - points[k][1]));
    const whole = lengths.reduce((sum, length) => sum + length, 0);
    let done = 0;
    lengths.forEach((length, k) => {
      stretches.push(...points[k], ...points[k + 1], done / whole, (done + length) / whole, lines.length, ...ink, width);
      done += length;
    });
    lines.push({ face, hot, fine: face >= 0 && !heavy, up, halo: face < 0 ? step / steps : 0, turn: 0, head, tail });
  }
  const turns = (hot: boolean) => [...new Set(lines.filter((l) => l.face >= 0 && l.hot === hot).map((l) => l.face))];
  const [cool, warm] = [turns(false), turns(true)];
  for (const line of lines) line.turn = (line.hot ? warm : cool).indexOf(line.face);
  return { lines, stretches: new Float32Array(stretches), cool: cool.length, warm: warm.length };
}

type Stop = [number, number[]];
const BLUE: Stop[] = [[0, [0.22, 0.533, 1]], [0.35, [0.345, 0.659, 1]], [0.7, [0.573, 0.835, 1]], [1, [0.875, 0.957, 1]]];
const RED: Stop[] = [[0, [1, 0.141, 0.212]], [0.5, [1, 0.255, 0.2]], [1, [1, 0.514, 0.341]]];
function mixStops(stops: Stop[], t: number) {
  const k = Math.max(1, stops.findIndex(([at]) => at >= t));
  const [[a, from], [b, to]] = [stops[k - 1], stops[k]];
  return from.map((value, i) => value + (to[i] - value) * clamp((t - a) / (b - a)));
}

// Vyo's Contour loop, from the moment the lines begin to sink: the old drawing sinks
// from edge to crest, the new one draws from crest to edge, face by face, and its red
// part comes last. Fills `pens` with where each line starts, stops, how many pens draw
// it, and its light. `fine` is the light of the three in four lines that aren't heavy.
const DRAW = 0.75;
const SIGNAL = 3.2;
const DONE = 4.7;
function penLines({ lines, cool, warm }: ReturnType<typeof unpackLines>, leaving: boolean, t: number, fine: number, pens: Float32Array) {
  const coolGap = cool > 1 ? Math.min(0.42, 0.9 / (cool - 1)) : 0;
  const coolRun = SIGNAL + 0.35 - DRAW - coolGap * (cool - 1);
  const pen = 0.46 * coolRun;
  const warmGap = warm > 1 ? 0.35 / (warm - 1) : 0;
  const warmRun = DONE - 0.1 - SIGNAL - warmGap * (warm - 1);
  lines.forEach((line, i) => {
    let [from, to, light] = [0, 1, 1];
    if (line.face < 0) {
      light = leaving ? 1 - ease((t - 0.18 * (1 - line.halo)) / 0.55) : ease((t - 2.95 - 0.45 * line.halo) / 0.7);
      light *= 0.8 * (1 - line.halo) ** 1.3;
    } else if (line.hot) {
      const reach = (u: number) => clamp((u * 1.12 - 0.12 * line.up - line.head) / Math.max(0.05, line.tail - line.head));
      if (leaving) from = reach(ease((t - 0.1) / 1.1));
      else to = reach(ease((t - SIGNAL - warmGap * line.turn) / warmRun));
    } else if (leaving) {
      light = 1 - ease((t - 0.42 * line.up) / 0.7);
    } else {
      to = ease((t - DRAW - coolGap * line.turn - (coolRun - pen) * (1 - line.up)) / pen);
    }
    if (line.fine) light *= fine;
    if (to - from <= 0.002) light = 0;
    pens.set([from, to, line.hot ? 2 : 1, light], i * 4);
  });
}

const WAYS: Record<string, number> = { hypher: 0, redis: 1, git: 2 };
// How long the old drawing has before the new one starts
const HEAD_START = [0.75, 1.2, 0.7];

function unpackPieces(name: string) {
  const bytes = bytesOf(DRAWINGS[name].pieces!);
  let [xx, yy, xy] = [0, 0, 0];
  for (let i = 0; i < bytes.length; i += 6) {
    const [x, y] = [(bytes[i] / 255) * SHEET[0] - 420, (bytes[i + 1] / 255) * ART - 440];
    xx += x * x;
    yy += y * y;
    xy += x * y;
  }
  const angle = Math.atan2(2 * xy, xx - yy) / 2;
  return { bytes, axis: [Math.cos(angle), Math.sin(angle)] };
}

export const createScene: LiveScene["createScene"] = (gl) => {
  const shared = ["u_size", "u_pointer"] as const;
  const programs = {
    table: createProgram(gl, TABLE_VERTEX, TABLE_FRAGMENT, [...shared, "u_captions", "u_print", "u_next", "u_left", "u_right", "u_slide"]),
    line: createProgram(gl, LINE_VERTEX, LINE_FRAGMENT, [...shared, "u_sheet", "u_pens"]),
    piece: createProgram(gl, PIECE_VERTEX, PIECE_FRAGMENT, [...shared, "u_sheet", "u_way", "u_leaving", "u_time", "u_axis"]),
  };

  const texture = () => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  };
  let waiting = 0;
  const picture = (url: URL) => {
    const made = texture();
    const image = new Image();
    waiting++;
    image.src = url.href;
    image.decode().then(
      () => {
        gl.bindTexture(gl.TEXTURE_2D, made);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        // Smaller copies keep the fine print calm on a small sheet
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        waiting--;
      },
      // Without its pictures the scene never starts, and the cover stays
      () => {},
    );
    return made;
  };
  const captions = picture(new URL("./vyo/captions.webp", import.meta.url));
  // Written out, so the bundler finds the files
  const prints = [
    picture(new URL("./vyo/vyo-riso.webp", import.meta.url)),
    picture(new URL("./vyo/shader-lab-optics.webp", import.meta.url)),
    picture(new URL("./vyo/ui-skills-alabaster.webp", import.meta.url)),
  ];

  const attribute = (at: number, size: number, stride: number, offset: number) => {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(at, 1);
  };
  const contours = CONTOURS.map((name) => {
    const drawing = unpackLines(name);
    const shape = gl.createVertexArray();
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, drawing.stretches, gl.STATIC_DRAW);
    attribute(0, 4, STRETCH, 0);
    attribute(1, 3, STRETCH, 4);
    attribute(2, 4, STRETCH, 7);
    const pens = texture();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return { ...drawing, shape, pens, count: drawing.stretches.length / STRETCH, state: new Float32Array(drawing.lines.length * 4) };
  });
  const collages = COLLAGES.map((name) => {
    const { bytes, axis } = unpackPieces(name);
    const shape = gl.createVertexArray();
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.UNSIGNED_BYTE, true, 6, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribIPointer(1, 2, gl.UNSIGNED_BYTE, 6, 4);
    gl.vertexAttribDivisor(1, 1);
    return { shape, axis, way: WAYS[name], count: bytes.length / 6 };
  });
  gl.bindVertexArray(null);

  return (seconds, pointer = AWAY) => {
    const [table, line, piece] = [programs.table(), programs.line(), programs.piece()];
    if (!table || !line || !piece || waiting) return false;

    const [width, height] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    const round = Math.floor(seconds / ROUND) % 3;
    const at = seconds % ROUND;
    const next = (round + 1) % 3;
    const [sinking, sliding, flying] = [at - CONTOUR_AT, at - PRINT_AT, at - COLLAGE_AT];
    const headStart = HEAD_START[collages[round].way];

    const start = ({ program, u_size, u_pointer }: NonNullable<typeof table | typeof line | typeof piece>) => {
      gl.useProgram(program);
      gl.uniform2f(u_size, width, height);
      gl.uniform3f(u_pointer, pointer.x, pointer.y, pointer.presence);
    };
    const use = (unit: number, made: WebGLTexture | null) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, made);
    };
    // Which words, and how much of them: the old ones fade, then the new ones
    const words = (names: string[], t: number): [number, number] =>
      t < 0.9 ? [CAPTIONS.indexOf(names[round]), 1 - ease((t - 0.3) / 0.6)] : [CAPTIONS.indexOf(names[next]), ease((t - 0.9) / 0.7)];

    gl.viewport(0, 0, width, height);
    gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);
    gl.bindVertexArray(null);
    start(table);
    use(0, captions);
    use(1, prints[round]);
    use(2, prints[next]);
    gl.uniform1i(table.u_captions, 0);
    gl.uniform1i(table.u_print, 1);
    gl.uniform1i(table.u_next, 2);
    gl.uniform2f(table.u_left, ...words(CONTOURS, sinking));
    gl.uniform2f(table.u_right, ...words(COLLAGES, flying));
    gl.uniform1f(table.u_slide, sliding);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Drawings stay on their sheet, above the words
    const unit = (width * 236) / 800 / SHEET[0];
    const clipTo = (sheet: number) => {
      const left = Math.round(width * (0.035 + (254 / 800) * sheet));
      const top = Math.round((height - SHEET[1] * unit) / 2);
      gl.scissor(left, height - top - Math.round(ART * unit), Math.round(SHEET[0] * unit), Math.round(ART * unit));
    };
    gl.enable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);

    // The brightest wins, so stretches of a line don't show where they overlap
    gl.blendEquation(gl.MAX);
    clipTo(0);
    start(line);
    gl.uniform1f(line.u_sheet, 0);
    gl.uniform1i(line.u_pens, 0);
    for (const leaving of [true, false]) {
      if (leaving ? sinking > 1.3 : sinking < DRAW) continue;
      const drawing = contours[leaving ? round : next];
      // On a small sheet all the lines together would close up into solid colour
      penLines(drawing, leaving, sinking, ease((unit - 0.3) / 0.35), drawing.state);
      use(0, drawing.pens);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, drawing.lines.length, 1, 0, gl.RGBA, gl.FLOAT, drawing.state);
      gl.bindVertexArray(drawing.shape);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, drawing.count);
    }

    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    clipTo(2);
    start(piece);
    gl.uniform1f(piece.u_sheet, 2);
    for (const leaving of [true, false]) {
      if (leaving ? flying > 2.5 : flying < headStart) continue;
      const collage = collages[leaving ? round : next];
      gl.uniform1i(piece.u_way, collage.way);
      gl.uniform1i(piece.u_leaving, leaving ? 1 : 0);
      gl.uniform1f(piece.u_time, leaving ? Math.max(0, flying) : flying - headStart);
      gl.uniform2f(piece.u_axis, collage.axis[0], collage.axis[1]);
      gl.bindVertexArray(collage.shape);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, collage.count);
    }
    return true;
  };
};
