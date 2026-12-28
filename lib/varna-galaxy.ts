// Data Art's Varna Weather Galaxy, drawn small: eleven years of weather over the
// Black Sea as one thread. A turn is a year, so winter lies on one side and summer on
// the other. A coil is a day, wide when the day swings between warm and cold. High
// pressure lifts the thread and storms drag it down. The shape and the colours are
// the piece's own (projects/varna-weather-galaxy in github.com/litterthanlit/data-art),
// from a daily record where the piece uses an hourly one.

import { AWAY, createProgram, type LiveScene } from "./live-scene";
import { FIRST_YEAR, VARNA_DAYS } from "./varna-days";

export const START_SECONDS = 216;
export const DENSITY = 2;

const DAY_MS = 86400000;
const ROW = 64; // days in a row of the texture

// Colours by temperature, from -14 to 36 °C, and the camera, shared by both programs
const COMMON = `
uniform vec2 u_size;
uniform float u_time;
uniform vec3 u_pointer;

const float TAU = 6.2831853;
const vec3 RAMP[5] = vec3[](
  vec3(0.847, 0.937, 1.0), vec3(0.165, 0.388, 0.961), vec3(0.31, 0.69, 0.635), vec3(1.0, 0.702, 0.278), vec3(1.0, 0.149, 0.071));

vec3 warmth(float celsius) {
  float x = clamp((celsius + 14.0) / 50.0, 0.0, 1.0) * 4.0;
  int i = int(min(x, 3.0));
  return mix(RAMP[i], RAMP[i + 1], x - float(i));
}

// The camera looks down at the disc and leans with the pointer
const float FOCUS = 2.4142; // 45 degrees
const float DISTANCE = 66.0;
const float LIFT = 0.12; // the disc sits a little above the middle
vec2 view() {
  vec2 lean = (u_pointer.xy - 0.5) * u_pointer.z;
  return vec2(0.74 + 0.05 * sin(u_time * 0.09) - 0.3 * lean.y, -0.03 * u_time - 0.5 * lean.x);
}
`;

// Every grain works out its own place on the thread from its number and its day
const THREAD_VERTEX = `${COMMON}
uniform highp sampler2D u_days; // years since the start, temperature, swing, pressure
uniform float u_count;
uniform int u_grains; // in each day
out vec3 v_light;
out float v_haze;

uvec3 scramble(uvec3 v) { // PCG3D, Jarzynski and Olano 2020
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}

vec4 dayAt(float day) {
  int i = int(clamp(day, 0.0, u_count - 1.0));
  return texelFetch(u_days, ivec2(i % ${ROW}, i / ${ROW}), 0);
}

void main() {
  vec3 chance = vec3(scramble(uvec3(uint(gl_VertexID), 7u, 1u))) / 4294967295.0;
  bool dust = gl_VertexID % 4 == 3;
  bool haze = gl_VertexID % 32 == 0; // one grain in 32 is a wide soft glow
  float day = (float(gl_VertexID) + chance.x) / float(u_grains);
  vec4 weather = mix(dayAt(day - 0.5), dayAt(day + 0.5), fract(day - 0.5));

  float hour = TAU * (fract(day) - 14.0 / 24.0); // warmest at two in the afternoon
  float warmer = weather.z * cos(hour); // than the day's average
  float angle = 0.5 * TAU + TAU * (weather.x - 0.04);
  float radius = 9.0 + 26.0 * weather.x / 11.0 + warmer * 0.17;
  vec3 p = vec3(cos(angle) * radius, (weather.w - 1010.0) * 0.15 + sin(hour) * weather.z * 0.17, sin(angle) * radius);
  p += (vec3(chance.yz, fract(chance.x * 91.7)) * 2.0 - 1.0) * (dust ? 0.42 : 0.05);

  vec2 turn = view();
  p.xz = mat2(cos(turn.y), sin(turn.y), -sin(turn.y), cos(turn.y)) * p.xz;
  float away = DISTANCE - p.y * sin(turn.x) - p.z * cos(turn.x);
  float up = p.y * cos(turn.x) - p.z * sin(turn.x);
  gl_Position = vec4(FOCUS * p.x * u_size.y / u_size.x, FOCUS * up + LIFT * away, 0.0, away);

  // A light runs along the thread at nine days a second and leaves a trail
  float behind = mod(u_time * 9.0, u_count) - day;
  float trail = step(0.0, behind) * exp(-max(behind, 0.0) / 9.0);

  float size = u_size.y / 440.0 * (60.0 / away) * (dust ? 0.8 : 1.0) * (1.0 + 0.6 * trail);
  gl_PointSize = max(size, 1.5) * (haze ? 14.0 : 1.0);
  v_haze = haze ? 1.0 : 0.0;
  float depth = mix(1.0, 0.34, smoothstep(DISTANCE - 32.0, DISTANCE + 40.0, away));
  v_light = (warmth(weather.y + warmer) * depth + vec3(1.0, 0.82, 0.58) * trail * 1.3)
          * (haze ? 0.07 : dust ? 0.4 : 1.0) * min(1.0, size / 1.5);
}`;

const THREAD_FRAGMENT = `
in vec3 v_light;
in float v_haze;
out vec4 color;
void main() {
  float grain = 1.0 - smoothstep(0.35 * (1.0 - v_haze), 1.0, 2.0 * length(gl_PointCoord - 0.5));
  color = vec4(v_light, 0.45 * (1.0 - v_haze)) * grain;
}`;

// The glow around the thread, worked out rather than blurred: how far this pixel is
// from the disc, and how warm that side of the year is
const GLOW_VERTEX = `
void main() {
  gl_Position = vec4(vec2(gl_VertexID << 1 & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0);
}`;

const GLOW_FRAGMENT = `${COMMON}
out vec4 color;
void main() {
  vec2 turn = view();
  vec2 p = (2.0 * gl_FragCoord.xy / u_size - 1.0 - vec2(0.0, LIFT)) * vec2(u_size.x / u_size.y, 1.0) / FOCUS;
  // Where the line of sight meets the disc
  vec3 ray = vec3(p.x, p.y * cos(turn.x) - sin(turn.x), -p.y * sin(turn.x) - cos(turn.x));
  vec3 eye = vec3(0.0, sin(turn.x), cos(turn.x)) * DISTANCE;
  vec2 at = (eye - ray * (eye.y / min(ray.y, -0.02))).xz;
  at = mat2(cos(turn.y), -sin(turn.y), sin(turn.y), cos(turn.y)) * at;
  float radius = length(at);
  float season = atan(at.y, at.x) - 0.5 * TAU + TAU * 0.04;
  float outside = max(radius - 35.0, 0.0) + 1.6 * max(9.0 - radius, 0.0);
  vec3 light = warmth(13.0 - 12.0 * cos(season - 0.45)) * 0.16 * exp(-outside / 9.0);
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  color = vec4(vec3(0.012, 0.012, 0.031) + light + (noise - 0.5) / 255.0, 1.0);
}`;

// The record as four numbers a day, with the years counted so that each is one full
// turn whatever its length
function unpackDays() {
  const bytes = Uint8Array.from(atob(VARNA_DAYS), (c) => c.charCodeAt(0));
  const count = bytes.length / 3;
  const days = new Float32Array(ROW * Math.ceil(count / ROW) * 4);
  for (let i = 0; i < count; i++) {
    const now = Date.UTC(FIRST_YEAR, 0, 1) + (i + 0.5) * DAY_MS;
    const year = new Date(now).getUTCFullYear();
    const start = Date.UTC(year, 0, 1);
    const years = year - FIRST_YEAR + (now - start) / (Date.UTC(year + 1, 0, 1) - start);
    days.set([years, bytes[i * 3] / 4 - 20, bytes[i * 3 + 1] / 20, bytes[i * 3 + 2] / 3 + 960], i * 4);
  }
  return { count, days };
}

export const createScene: LiveScene["createScene"] = (gl) => {
  const shared = ["u_size", "u_time", "u_pointer"] as const;
  const glowProgram = createProgram(gl, GLOW_VERTEX, GLOW_FRAGMENT, shared);
  const threadProgram = createProgram(gl, THREAD_VERTEX, THREAD_FRAGMENT, [...shared, "u_days", "u_count", "u_grains"]);

  const { count, days } = unpackDays();
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, ROW, days.length / 4 / ROW, 0, gl.RGBA, gl.FLOAT, days);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return (seconds, pointer = AWAY) => {
    const glow = glowProgram();
    const thread = threadProgram();
    if (!glow || !thread) return false;
    const [width, height] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    gl.viewport(0, 0, width, height);
    for (const { program, u_size, u_time, u_pointer } of [glow, thread]) {
      gl.useProgram(program);
      gl.uniform2f(u_size, width, height);
      gl.uniform1f(u_time, seconds);
      gl.uniform3f(u_pointer, pointer.x, pointer.y, pointer.presence);
    }

    gl.useProgram(glow.program);
    gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // A small picture has fewer pixels to fill, so it takes fewer grains
    const grains = height > 900 ? 96 : 48;
    gl.useProgram(thread.program);
    gl.uniform1f(thread.u_count, count);
    gl.uniform1i(thread.u_grains, grains);
    gl.enable(gl.BLEND);
    gl.drawArrays(gl.POINTS, 0, count * grains);
    return true;
  };
};
