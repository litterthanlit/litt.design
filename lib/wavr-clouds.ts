// Wavr's Resonance, in its Dusk colours, as one small shader: three banks of cloud
// with the sun low behind them, opening and closing like a slow breath. The maths is
// ported from @wavr/core (gradients.glsl and common.glsl) with this look's settings
// filled in, so the page doesn't load the whole engine. Not ported: wide-gamut
// colour, and the wave a click sends through the clouds, since here a click opens
// the project.

import { AWAY, createProgram, type LiveScene } from "./live-scene";

export const START_SECONDS = 30;

// Wavr draws these clouds at 0.72 of a retina screen's pixels: soft light gains
// nothing from more
export const DENSITY = 1.44;

// One triangle over the whole canvas
const VERTEX = `
void main() {
  gl_Position = vec4(vec2(gl_VertexID << 1 & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `
uniform vec2 u_size;
uniform float u_time;
uniform vec3 u_pointer;
out vec4 color;

// An sRGB colour as linear light. A macro, so the compiler works the colours out once.
#define LIGHT(r, g, b) mix(vec3(r, g, b) / 12.92, pow((vec3(r, g, b) + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), vec3(r, g, b)))

// From the deepest shadow to the brightest light
const vec3 DUSK[5] = vec3[](
  LIGHT(0.02, 0.022, 0.045), LIGHT(0.09, 0.11, 0.19), LIGHT(0.32, 0.32, 0.42),
  LIGHT(0.8, 0.55, 0.44), LIGHT(1.0, 0.89, 0.72));

// Linear light to sRGB. Past white it bleaches, as bright light does on film.
vec3 toDisplay(vec3 c) {
  c = max(c, 0.0);
  float peak = max(max(c.r, c.g), c.b);
  if (peak > 0.94) {
    float shoulder = 0.94 + 0.06 * tanh(min((peak - 0.94) / 0.06, 10.0));
    c = mix(c * (shoulder / peak), vec3(shoulder), 1.0 - shoulder / peak);
  }
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}

// Simplex noise (Ashima Arts, webgl-noise)
vec3 permute(vec3 x) {
  x = (x * 34.0 + 1.0) * x;
  return x - floor(x / 289.0) * 289.0;
}

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = x0.x > x0.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i -= floor(i / 289.0) * 289.0;
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m *= m;
  m *= m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 a = x - floor(x + 0.5);
  m *= 1.79284291400159 - 0.85373472095314 * (a * a + h * h);
  return 130.0 * dot(m, vec3(a.x * x0.x + h.x * x0.y, a.yz * x12.xz + h.yz * x12.yw));
}

vec3 stop(int i) {
  return DUSK[clamp(i, 0, 4)];
}

// A smooth curve through the colours, 0 to 1
vec3 ramp(float t) {
  float x = t * 4.0;
  int i = int(floor(x));
  float f = x - float(i);
  vec3 a = stop(i - 1), b = stop(i), c = stop(i + 1), d = stop(i + 2);
  return max(b + 0.5 * f * (c - a + f * (2.0 * a - 5.0 * b + 4.0 * c - d + f * (3.0 * (b - c) + d - a))), 0.0);
}

// How thick one bank of cloud is here, which way it faces, and a smoother version
// of it for the waves of light to follow
float bank(vec2 p, float time, out float relief, out float ridge) {
  const mat2 turn = mat2(1.59, 1.24, -1.24, 1.59);
  float footprint = max(length(dFdx(p)), length(dFdy(p)));
  vec2 current = vec2(2.1, 1.8) + vec2(0.06, -0.07) * time;
  float density = 0.0;
  float weight = 0.53;
  for (int i = 0; i < 8; i++) {
    // Rounds off the cusp of abs(noise), so each billow is soft
    float n = snoise(p);
    density += weight * (sqrt(n * n + 0.02) - 0.362 + 0.31 * n);
    if (i == 0) ridge = density;
    if (i == 1) {
      ridge = mix(ridge, density, 0.62);
      vec2 slope = vec2(dFdx(density), dFdy(density)) * u_size.y;
      relief = dot(slope, vec2(0.32, -0.72)) / (length(slope) + 2.0);
    }
    p = turn * p + current;
    footprint *= 2.016;
    weight *= 0.47;
    // Features smaller than a pixel fade out
    if (i >= 1) weight *= 1.0 - smoothstep(0.16, 0.58, footprint);
  }
  return density;
}

void main() {
  float aspect = u_size.x / u_size.y;
  float scale = 1.0 / sqrt(max(0.65, aspect));
  float time = u_time * 0.5;
  vec2 p = (gl_FragCoord.xy / u_size - 0.5) * vec2(aspect, 1.0) * scale;
  vec2 lightAt = 0.048 * vec2(cos(0.32 * time), sin(0.32 * time)) - vec2(0.09, 0.0);

  // The clouds part under the pointer, the near ones most
  vec2 fromHand = p - (u_pointer.xy - 0.5) * vec2(aspect, 1.0) * scale;
  float lift = 0.7 * u_pointer.z * exp(-9.0 * dot(fromHand, fromHand));

  float lightDistance = length(p - lightAt);
  float backlight = exp(-2.2 * lightDistance);
  vec2 flow = vec2(snoise(p * 2.2 + 0.085 * time), snoise(p * 1.5 - 0.055 * time + 2.7));
  p += flow * 0.01745;

  // A breath lasts 13 seconds and carries four waves of light
  float beat = time * (6.2831853 / 1.625);
  float breath = 0.25 * beat;
  float light = 0.52 + 0.36 * backlight + 0.072 * flow.y;

  // Back to front. The near bank swells further, and later than the others.
  for (int i = 0; i < 3; i++) {
    float z = float(i);
    float swell = sin(breath - 0.37 * z);
    float size = (1.15 - 0.30 * z) * (1.0 - (0.052 + 0.026 * z) * swell);
    vec2 drift = vec2(0.026 - 0.034 * z, 0.036 - 0.012 * z) * time;
    vec2 at = size * p + drift + z * (vec2(7.5, 3.2) + 0.006 * flow.yx) - fromHand * lift * (0.06 + 0.22 * z);
    float relief, ridge;
    float billows = bank(at, time, relief, ridge);
    float fold = 0.23 * sin(dot(p, vec2(2.4, 5.2)) + 2.23 * z + 0.22 * sin(0.5 * time));

    float wave = exp(2.4 * (cos(11.0 * (ridge + fold) + beat - 1.1 * z + 2.6 * flow.y) - 1.0));
    float depth = billows + fold + 0.354 * lightDistance - 0.095 * z - 0.083 + 0.036 * swell + 0.008 * wave;
    // The far bank closes the sky, so it has no edge to light
    float lining = depth + 0.03;
    float rim = i == 0 ? 0.0 : exp(-lining * lining / (lining > 0.0 ? 0.012 : 0.035));
    float lit = 0.40 - 0.15 * z - 0.39 * depth + 0.16 * relief + 0.36 * backlight
              + (0.225 + 0.31 * backlight) * rim
              + lift * (0.095 + 0.14 * rim) + 0.025 * wave;
    light = mix(light, lit, i == 0 ? 0.8 : smoothstep(-0.20, 0.10, depth));
  }
  light = clamp(light + 0.02 * sin(breath - 0.3), 0.0, 1.0);

  // A trace of noise, so dark gradients don't show steps
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  color = vec4(toDisplay(ramp(light)) + (noise - 0.5) / 255.0, 1.0);
}`;

export const createScene: LiveScene["createScene"] = (gl) => {
  const program = createProgram(gl, VERTEX, FRAGMENT, ["u_size", "u_time", "u_pointer"]);
  return (seconds, pointer = AWAY) => {
    const clouds = program();
    if (!clouds) return false;
    gl.useProgram(clouds.program);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform2f(clouds.u_size, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform1f(clouds.u_time, seconds);
    gl.uniform3f(clouds.u_pointer, pointer.x, pointer.y, pointer.presence);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };
};
