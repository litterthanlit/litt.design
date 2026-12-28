// Hypher's handoff, told as light. The mark is two blocks and an open bridge: the agent
// you leave and the agent you start in. Light trickles out of the left block, builds
// until the bridge is full, then pours into the right one, which flares, and the water
// around them is lit by it. The mark, the timings and the water are Hypher's own, from
// github.com/litterthanlit/hypher (warpStars.ts and longExposureShader.ts).
//
// Simplex noise: Ian McEwan and Stefan Gustavson, webgl-noise (MIT). Hash: Dave Hoskins,
// Hash without Sine (MIT).

import { AWAY, createProgram, type LiveScene } from "./live-scene";

// The bridge almost full, with single streaks still showing
export const START_SECONDS = 5.4;
export const DENSITY = 2;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const mix = (from: number, to: number, t: number) => from + (to - from) * t;

// One turn of the story, in seconds. No light leaves after `cut`, the right block is at
// its brightest at `flare`, and everything is out from `dark` until the turn ends.
const BUILD = 0.8;
const FULL = 6;
const CUT = 6.5;
const FLARE = 6.95;
const DARK = 7.8;
const TURN = 8.4;

// How much is going on, 0 to 1: a trickle, a long climb, a hold and a fall
function intensity(t: number) {
  if (t < BUILD) return 0.1 * smooth(t / BUILD);
  const climb = clamp((t - BUILD) / (FULL - BUILD));
  return mix(0.1, 1, climb ** 3 * (4 - 3 * climb)) * (1 - smooth((t - FLARE) / (DARK - FLARE)));
}

// The light speeds up as it builds, so it moves by a clock of its own. For steps through
// the turn, what that clock says, and how much of the light is let out then.
const STEPS = 840;
const clock = new Float32Array(STEPS + 1);
const letOut = new Float32Array(STEPS + 1);
const pace = (t: number) => 0.08 + 1.52 * intensity(t);
for (let i = 0; i <= STEPS; i++) {
  const t = (TURN * i) / STEPS;
  if (i) clock[i] = clock[i - 1] + (TURN / STEPS) * pace(t - TURN / STEPS / 2);
  letOut[i] = (0.55 * intensity(t) ** 2 + 0.45 * intensity(t)) * (1 - smooth((t - CUT + 0.3) / 0.3));
}
function clockAt(t: number) {
  const at = clamp(t / TURN) * STEPS;
  const i = Math.min(STEPS - 1, Math.floor(at));
  return mix(clock[i], clock[i + 1], at - i);
}
function letOutAt(tau: number) {
  if (tau <= 0) return 0;
  let [low, high] = [0, STEPS];
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (clock[middle] <= tau) low = middle;
    else high = middle;
  }
  return letOut[low];
}

// The mark is 446 units wide and 94 high, and the bridge is the part between the blocks
const MARK = [446, 94];
const LEFT = 137.02;
const RIGHT = 278.158;
const TOP = 25.608;
const BOTTOM = 73.389;

// A number from 0 to 1 that depends only on its arguments
function chance(slot: number, trip: number, salt: number) {
  let h = Math.imul(slot + 1, 0x85ebca6b) ^ Math.imul(trip + 1, 0xc2b2ae35) ^ Math.imul(salt + 1, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Three depths of streak. The far ones are many, thin, dim and slow.
const DEPTHS = [
  { count: 880, speed: [169, 282], width: [0.3, 0.4], alpha: [0.35, 0.55] },
  { count: 560, speed: [282, 486], width: [0.4, 0.55], alpha: [0.55, 0.8] },
  { count: 160, speed: [486, 790], width: [0.55, 0.7], alpha: [0.85, 1] },
];
const STREAKS = DEPTHS.flatMap(({ count, speed, width, alpha }) =>
  Array.from({ length: count }, (_, i) => {
    const depth = chance(i, count, 4);
    const own = mix(speed[0], speed[1], depth);
    const length = Math.min(own / 30, 22.6);
    const period = (RIGHT - LEFT + length * 1.6) / own;
    return { speed: own, width: mix(width[0], width[1], depth), length, period, phase: chance(i, count, 5) * period, alpha };
  }),
);

// Fills `out` with the streaks in the bridge at a moment: head, height, length, width
// and brightness of each. Returns how many there are.
const NUMBERS = 5;
function placeStreaks(t: number, out: Float32Array) {
  const tau = clockAt(t);
  const speed = pace(t);
  const much = intensity(t);
  // A slow streak is a point
  const point = 1.2 * (1 - smooth(speed / 0.4));
  let count = 0;
  STREAKS.forEach((streak, i) => {
    const age = tau + streak.phase;
    const trip = Math.floor(age / streak.period);
    // Whether it's let out is settled where its trip begins, so none appears halfway
    if (trip < 1 || chance(i, trip, 3) >= letOutAt(trip * streak.period - streak.phase)) return;
    const head = LEFT + streak.speed * (age - trip * streak.period);
    const length = Math.max(streak.length * speed, point);
    if (head - length > RIGHT) return;
    const alpha = mix(streak.alpha[0], streak.alpha[1], chance(i, trip, 2));
    const width = Math.max(streak.width * (1 + 0.35 * much), point * 0.8);
    out.set([head, mix(TOP + 0.5, BOTTOM - 0.5, chance(i, trip, 1)), length, width, mix(alpha, 1, 0.4 * much ** 1.4)], count++ * NUMBERS);
  });
  return count;
}

const FULL_SCREEN = `
void main() {
  gl_Position = vec4(vec2(gl_VertexID << 1 & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0);
}`;

const HASH = `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
`;

// The water's height as a grey, and which way it runs. Smooth, so a small picture of it
// is enough. It repeats after 26 seconds.
const WATER_FRAGMENT = `
uniform vec2 u_size;
uniform float u_aspect;
uniform float u_seconds;
out vec4 color;
const float TAU = 6.28318530718;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289((x * 34.0 + 10.0) * x); }
float simplex(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - 0.5;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  vec3 ns = 0.142857142857 * vec3(2.0, 0.5, 1.0) - vec3(0.0, 1.0, 0.0);
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = inversesqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m *= m;
  return 48.0 * dot(m * m, norm * vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
float noise(vec3 p) { return simplex(p + vec3(121.219, 38.297, 63.959)); }
float still(vec2 p) { return noise(vec3(p, 0.37)); }
// Goes round a circle in the noise, so the last moment meets the first
float loop(vec2 p, float radius) {
  float a = u_seconds / 26.0 * TAU;
  return noise(vec3(p + vec2(cos(a), sin(a)) * radius, sin(a) * radius * 0.5));
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y) / u_size;
  // Hypher draws it for a 16:9 page, and this covers the card with it
  vec2 share = u_aspect > 1.7778 ? vec2(1.0, 1.7778 / u_aspect) : vec2(u_aspect / 1.7778, 1.0);
  vec2 at = uv * share + vec2(0.3, 0.5) * (1.0 - share);
  float u = at.x * 1.7778;
  float v = at.y;

  float flow = 3.14159 - v * 0.45 + loop(vec2(u * 1.1 + 20.0, v * 1.1), 0.25) * 0.4712;
  float s = 1.2 * (1.0 + pow(1.0 - v, 1.5) * 2.4) * 2.2;
  vec2 warped = vec2(u, v) + 0.16 * vec2(loop(vec2(u, v) * 1.3, 0.35), loop(vec2(u * 1.3 + 9.1, v * 1.3 + 3.7), 0.35));
  float a = -warped.x * s * 0.3;
  float b = -warped.y * s * 2.0;
  float swell = sin(b * 3.4 + still(vec2(a * 0.3, b * 0.25)) * 1.3 + u_seconds / 26.0 * TAU);
  float chop = loop(vec2(a, b), 0.3) * 0.6 + loop(vec2(a * 2.1 + 5.0, b * 2.1), 0.3) * 0.28 + noise(vec3(a * 4.3 + 11.0, b * 4.3, 3.0)) * 0.12;
  float high = 0.5 + (swell * 0.45 + chop * 0.55) * 0.62;

  float tone = pow(clamp(high, 0.0, 1.0), 1.6) * 2.0;
  float grey = mix(mix(0.039, 0.165, min(tone, 1.0)), 0.478, clamp(tone - 1.0, 0.0, 1.0));
  // Foam on the crests, and one large breaker in front
  float breaker = smoothstep(0.35, 1.0, v) * smoothstep(0.15, 0.55, 0.5 + loop(vec2(u * 0.9 + 40.0, v * 0.9), 0.2) * 0.9 - abs(u - 1.2444) * 0.35);
  float edge = 0.756 - breaker * 0.385;
  float foam = smoothstep(edge, edge + 0.16 + breaker * 0.18, high + still(vec2(u, v) * 14.0) * 0.08);
  color = vec4(mix(grey, 0.929, foam), cos(flow) * 0.5 + 0.5, sin(flow) * 0.5 + 0.5, 1.0);
}`;

// Drags the water along its own direction, as a slow shutter would
const SMEAR_FRAGMENT = `
uniform vec2 u_size;
uniform float u_reach;
uniform sampler2D u_water;
out vec4 color;
${HASH}
vec3 water(vec2 p) {
  vec2 cell = floor(p) + 0.5;
  vec4 f = texture(u_water, vec2(cell.x, u_size.y - cell.y) / u_size);
  float hair = 1.0 + (hash12(cell + 31.7) - 0.5) * 0.22 * (0.15 + 0.85 * cell.y / u_size.y);
  return vec3(f.r * hair, f.gb * 2.0 - 1.0);
}
void main() {
  vec2 start = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y);
  float v = start.y / u_size.y;
  float stride = u_reach * (0.7 + 0.3 * v) / 12.0;
  vec3 middle = water(start);
  float sum = middle.r;
  for (float way = -1.0; way < 2.0; way += 2.0) {
    vec2 p = start;
    vec3 here = middle;
    for (float i = 1.0; i < 13.0; i++) {
      p = clamp(p + here.yz * stride * way, vec2(0.0), u_size - 0.01);
      here = water(p);
      sum += here.r * (1.0 - i / 13.0);
    }
  }
  float grey = mix(sum / 13.0, middle.r, 0.21 * (1.0 - v * 0.8));
  color = vec4(vec3(clamp((grey - 0.502) * 1.3 + 0.502, 0.0, 1.0)), 1.0);
}`;

const COMMON = `
uniform vec2 u_canvas;
uniform vec3 u_pointer;
const vec2 MARK = vec2(${MARK.map((n) => n.toFixed(1)).join(", ")});
const vec3 INK = vec3(0.957, 0.957, 0.949);
// Pixels to a unit of the mark, which takes up 72% of the width
float scale() { return u_canvas.x * 0.72 / MARK.x; }
vec2 origin() { return 0.5 * (u_canvas - MARK * scale()); }
vec2 hand() { return (vec2(u_pointer.x, 1.0 - u_pointer.y) * u_canvas - origin()) / scale(); }
`;

// The water as it's lit, the blocks and their glow
const STAGE_FRAGMENT = `${COMMON}
uniform sampler2D u_image;
uniform float u_grain;
uniform vec4 u_glow; // the left block's glow, near and wide, then the right block's
uniform float u_stream[9]; // how much light there is along the bridge
out vec4 color;
${HASH}

// How far a point is outside each block
float leftBlock(vec2 p) {
  vec2 q = abs(p - vec2(68.5, 49.03)) - vec2(65.0, 41.47);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 3.5;
}
float rightBlock(vec2 p) {
  const vec2 v[5] = vec2[](vec2(282.158, 4.0), vec2(411.98, 4.0), vec2(441.33, 86.565), vec2(309.49, 86.565), vec2(282.158, 71.987));
  float d = dot(p - v[0], p - v[0]);
  float side = 1.0;
  for (int i = 0, j = 4; i < 5; j = i, i++) {
    vec2 e = v[j] - v[i];
    vec2 w = p - v[i];
    vec2 b = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
    d = min(d, dot(b, b));
    bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x);
    if (all(c) || all(not(c))) side = -side;
  }
  return side * sqrt(d) - 4.0;
}
// What a blurred edge leaves at a distance from it
float blurred(float d, float spread) {
  float x = max(d, 0.0) / spread;
  return 0.5 * exp(-x * (1.1 + 0.45 * x));
}
float grainAt(vec2 cell) { return hash12(cell) + hash12(cell + 61.7) - 1.0; }

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, u_canvas.y - gl_FragCoord.y);
  vec2 p = (pixel - origin()) / scale();
  float toLeft = leftBlock(p);
  float toRight = rightBlock(p);

  // The light in the bridge, softly, past its edges too
  float along = clamp((p.x - ${LEFT}) / ${(RIGHT - LEFT).toFixed(3)}, 0.0, 1.0) * 7.999;
  float stream = mix(u_stream[int(along)], u_stream[int(along) + 1], fract(along));
  vec2 past = max(abs(p - vec2(${((LEFT + RIGHT) / 2).toFixed(3)}, 49.5)) - vec2(70.6, 23.9), 0.0);
  float bridge = length(past);

  // The water lies in the dark until the light reaches it
  float lit = 0.2
    + 1.5 * u_glow.y * exp(-max(toLeft, 0.0) / 75.0)
    + 1.9 * u_glow.w * exp(-max(toRight, 0.0) / 95.0)
    + 0.35 * stream * exp(-bridge / 60.0);
  vec2 away = p - hand();
  lit += 0.75 * u_pointer.z * exp(-dot(away, away) / 5000.0);
  float water = texture(u_image, gl_FragCoord.xy / u_canvas).r;
  // Calmer right behind the mark, so the light in the bridge is easy to see
  water *= mix(0.3, 1.0, smoothstep(0.0, 110.0, min(bridge, min(toLeft, toRight))));
  float grey = 0.028 + water * min(lit, 1.25);

  vec2 cell = floor(gl_FragCoord.xy);
  float grain = mix(grainAt(cell + u_grain), grainAt(floor(cell * 0.5) + u_grain), 0.35);
  grey += grain * 0.09 * grey * (1.0 - grey) * smoothstep(0.05, 0.3, grey) + (hash12(cell + 91.7) - 0.5) / 255.0;

  float glow = u_glow.x * blurred(toLeft, 6.0) + u_glow.y * blurred(toLeft, 16.0)
    + u_glow.z * blurred(toRight, 6.0) + u_glow.w * blurred(toRight, 16.0)
    + 0.22 * stream * exp(-bridge / 6.0);
  vec3 seen = mix(vec3(grey), INK, clamp(glow, 0.0, 1.0));
  float block = clamp(0.5 - min(toLeft, toRight) * scale(), 0.0, 1.0);
  color = vec4(mix(seen, INK, block), 1.0);
}`;

const STREAK_VERTEX = `${COMMON}
layout(location = 0) in vec4 a_streak; // head, height, length and width
layout(location = 1) in float a_alpha;
out float v_along;
out float v_across;
flat out vec2 v_ink; // half its width in pixels, and how bright it is
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  // Thinner than a pixel, it's as wide as one and fainter
  float width = a_streak.w * scale();
  float half_ = 0.5 * max(width, 1.0);
  vec2 at = vec2(a_streak.x - a_streak.z * (1.0 - corner.x), a_streak.y);
  // The streaks part round the pointer
  vec2 away = at - hand();
  at.y += sign(away.y) * 13.0 * u_pointer.z * exp(-dot(away, away) / 420.0);
  at.y = clamp(at.y, ${TOP}, ${BOTTOM});
  v_along = corner.x;
  v_across = (corner.y * 2.0 - 1.0) * (half_ + 0.5);
  v_ink = vec2(half_, a_alpha * min(1.0, 0.35 + 0.65 * width));
  vec2 pixel = origin() + at * scale() + vec2(0.0, v_across);
  gl_Position = vec4(pixel / u_canvas * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;

const STREAK_FRAGMENT = `${COMMON}
in float v_along;
in float v_across;
flat in vec2 v_ink;
out vec4 color;
void main() {
  // Nothing at the tail and full at the head
  float fade = v_along * mix(0.5, 1.0, v_along);
  float alpha = v_ink.y * fade * clamp(v_ink.x + 0.5 - abs(v_across), 0.0, 1.0);
  color = vec4(INK * alpha, alpha);
}`;

export const createScene: LiveScene["createScene"] = (gl) => {
  const programs = {
    water: createProgram(gl, FULL_SCREEN, WATER_FRAGMENT, ["u_size", "u_aspect", "u_seconds"]),
    smear: createProgram(gl, FULL_SCREEN, SMEAR_FRAGMENT, ["u_size", "u_reach", "u_water"]),
    stage: createProgram(gl, FULL_SCREEN, STAGE_FRAGMENT, ["u_canvas", "u_pointer", "u_image", "u_grain", "u_glow", "u_stream"]),
    streak: createProgram(gl, STREAK_VERTEX, STREAK_FRAGMENT, ["u_canvas", "u_pointer"]),
  };

  // The two small pictures of the water, before and after the shutter
  const picture = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    const target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, target, width: 0, height: 0 };
  };
  const [rough, smeared] = [picture(), picture()];
  const paint = (into: typeof rough, width: number, height: number) => {
    if (into.width !== width || into.height !== height) {
      Object.assign(into, { width, height });
      gl.bindTexture(gl.TEXTURE_2D, into.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, into.target);
    gl.viewport(0, 0, width, height);
  };

  const streaks = new Float32Array(STREAKS.length * NUMBERS);
  const buffer = gl.createBuffer();
  const shape = gl.createVertexArray();
  gl.bindVertexArray(shape);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, streaks.byteLength, gl.DYNAMIC_DRAW);
  for (const [at, size, offset] of [[0, 4, 0], [1, 1, 16]]) {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, NUMBERS * 4, offset);
    gl.vertexAttribDivisor(at, 1);
  }
  gl.bindVertexArray(null);

  return (seconds, pointer = AWAY) => {
    const [water, smear, stage, streak] = [programs.water(), programs.smear(), programs.stage(), programs.streak()];
    if (!water || !smear || !stage || !streak) return false;

    const [width, height] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    const small = Math.min(0.5, 640 / Math.max(width, height, 1));
    const [w, h] = [Math.max(32, Math.round(width * small)), Math.max(32, Math.round(height * small))];
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE0);

    paint(rough, w >> 1, h >> 1);
    gl.useProgram(water.program);
    gl.uniform2f(water.u_size, w >> 1, h >> 1);
    gl.uniform1f(water.u_aspect, width / height);
    gl.uniform1f(water.u_seconds, (seconds + 4) % 26);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    paint(smeared, w, h);
    gl.useProgram(smear.program);
    gl.bindTexture(gl.TEXTURE_2D, rough.texture);
    gl.uniform1i(smear.u_water, 0);
    gl.uniform2f(smear.u_size, w, h);
    gl.uniform1f(smear.u_reach, Math.max(w, h * 1.7778) * 0.144);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const t = seconds % TURN;
    const much = intensity(t);
    const leaving = 1 - smooth((t - CUT) / (FLARE + 0.3 - CUT));
    // It takes the light half a second to cross
    const before = intensity(Math.max(0, t - 0.5));
    const flare = 0.4 * smooth((t - CUT) / (FLARE - CUT));
    const fall = 1 - smooth((t - FLARE) / (DARK - FLARE));
    const tau = clockAt(t);
    const stream = Array.from({ length: 9 }, (_, i) => letOutAt(tau - ((i / 8) * (RIGHT - LEFT)) / 330));

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(stage.program);
    gl.bindTexture(gl.TEXTURE_2D, smeared.texture);
    gl.uniform1i(stage.u_image, 0);
    gl.uniform2f(stage.u_canvas, width, height);
    gl.uniform3f(stage.u_pointer, pointer.x, pointer.y, pointer.presence);
    gl.uniform1f(stage.u_grain, (Math.floor(seconds * 30) * 97) % 2048);
    gl.uniform4f(
      stage.u_glow,
      0.62 * much ** 0.8 * leaving,
      0.45 * much ** 1.1 * leaving,
      (0.5 * before ** 1.3 + 1.2 * flare) * fall,
      (0.35 * before ** 1.6 + 1.4 * flare) * fall,
    );
    gl.uniform1fv(stage.u_stream, stream);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const count = placeStreaks(t, streaks);
    if (!count) return true;
    gl.useProgram(streak.program);
    gl.uniform2f(streak.u_canvas, width, height);
    gl.uniform3f(streak.u_pointer, pointer.x, pointer.y, pointer.presence);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, streaks, 0, count * NUMBERS);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    return true;
  };
};
