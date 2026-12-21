// Two of Wavr's newest looks as one small shader: Corona gives the strands of
// light, Cove gives them their colour, mixed with Wavr's "color" blend mode.
// The maths is ported from @wavr/core (gradients.glsl, blend-modes.glsl and
// mouse.glsl) with this look's settings filled in, so the page doesn't load the
// whole engine. Not ported: the bloom and grain passes, and wide-gamut colour.
//
// scripts/covers/build.mjs runs this file to draw the still cover.

// Where the clock starts. The cover is this moment, so the light starts moving
// from the picture that's already there.
export const START_SECONDS = 138;

// x and y run from 0 to 1, y up. The velocity is in canvas heights per second.
export type LightPointer = { x: number; y: number; velocityX: number; velocityY: number; presence: number };

// One triangle over the whole canvas. It also works out where Cove's pools of
// light are, once a frame rather than once a pixel.
const VERTEX = `#version 300 es
precision highp float;

uniform vec2 u_size;
uniform float u_time;
flat out vec3 v_pools[6]; // centre in canvas heights, then 1 / radius

vec2 hash22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

void main() {
  gl_Position = vec4(vec2(gl_VertexID << 1 & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0);

  vec2 halfSize = 0.5 * vec2(u_size.x / u_size.y, 1.0);
  float time = u_time * 0.5;
  for (int i = 0; i < 6; i++) {
    float n = float(i);
    vec2 h = hash22(vec2(n, 4.3));
    // Every other pool goes round the other way
    float a = 6.28318 * (n + 0.5 * h.x) / 6.0 + (i % 2 == 0 ? 1.0 : -0.8) * time * (0.05 + 0.04 * h.y)
            + 0.4 * sin(time * 0.07 + n * 1.9);
    float radius = min(halfSize.x, halfSize.y) * 0.66 * (0.8 + 0.4 * h.x);
    v_pools[i] = vec3(halfSize * (0.86 + 0.2 * h.y) * vec2(cos(a), sin(a)), 1.0 / radius);
  }
}`;

const FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 u_size;
uniform float u_time;
uniform vec4 u_pointer; // position, then velocity
uniform float u_presence;
flat in vec3 v_pools[6];
out vec4 color;

// An sRGB colour as linear light. A macro, so the compiler works the colours out once.
#define LIGHT(r, g, b) mix(vec3(r, g, b) / 12.92, pow((vec3(r, g, b) + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), vec3(r, g, b)))

// The strands, from the dark between them to their hottest
const vec3 STRANDS[6] = vec3[](
  LIGHT(0.006, 0.008, 0.016), LIGHT(0.035, 0.07, 0.16), LIGHT(0.18, 0.34, 0.62),
  LIGHT(0.5, 0.68, 0.9), LIGHT(0.82, 0.9, 0.98), LIGHT(0.98, 0.99, 1.0));

// The room that colours them: its dark, three drifting pools (violet, coral, peach) and its rim
const vec3 ROOM = LIGHT(0.10, 0.04, 0.30);
const vec3 POOLS[3] = vec3[](LIGHT(0.38, 0.26, 0.98), LIGHT(0.98, 0.47, 0.33), LIGHT(1.0, 0.62, 0.44));
const vec3 RIM = LIGHT(1.0, 0.82, 0.68);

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

// ---- Corona: strands of light pouring round a dark middle ----

const float FILL = 0.65;
const float WAIST = 0.2996; // where the strands pass the middle, in canvas heights
const float DISPERSION = 0.00565;

vec3 strand(int i) {
  return STRANDS[clamp(i, 0, 5)];
}

// A smooth curve through the strand colours, 0 to 1
vec3 ramp(float t) {
  float x = t * 5.0;
  int i = int(floor(x));
  float f = x - float(i);
  vec3 a = strand(i - 1), b = strand(i), c = strand(i + 1), d = strand(i + 2);
  return max(b + 0.5 * f * (c - a + f * (2.0 * a - 5.0 * b + 4.0 * c - d + f * (3.0 * (b - c) + d - a))), 0.0);
}

float mirrored(vec2 q) {
  return 0.5 * (snoise(q) + snoise(vec2(-q.x, q.y)));
}

// Fine lines along the strands, faded out before they get thinner than the pixels
float filaments(float u, float s, float frequency, float time, float width) {
  float n = 0.5 + 0.5 * snoise(vec2(abs(u) * frequency, s * 0.6 - time * 0.12));
  return mix(n * n * 1.6, 0.53, smoothstep(0.25, 0.6, width * frequency));
}

vec3 corona(vec2 p, float time) {
  // u runs across the strands and s along them
  float sy = asinh(p.y / WAIST);
  float s = sqrt(sy * sy + 0.3);
  float u = atan(p.x, sqrt(p.y * p.y + WAIST * WAIST));
  u += 0.15 * mirrored(vec2(u * 0.5, sy * 0.3 - time * 0.05)) * min(s, 1.5);
  float width = fwidth(u);

  float lobe = mirrored(vec2(u * 0.8, sy * 0.35 - time * 0.07))
             + 0.35 * mirrored(vec2(u * 2.1 + 3.1, sy * 0.8 - time * 0.1));
  lobe = smoothstep(-0.15 - 0.4 * FILL, 0.95 - 0.2 * FILL, lobe);
  float r = length(p * vec2(0.8, 1.0));
  float re = r * 0.12 / WAIST * (0.7 + 0.6 * FILL);
  float eye = smoothstep(0.03, 0.17, re) * (1.0 + 0.8 * exp(-re * re / 0.05));
  float fall = exp(-r * (1.8 - FILL));

  // Red sits a little outside blue, as light splits through glass
  vec3 lines = vec3(0.0);
  float frequency = 11.05;
  float weight = 1.0;
  float total = 0.0;
  for (int i = 0; i < 3; i++) {
    float t = time * (1.0 + 0.4 * float(i)) + float(i) * 11.0;
    lines += weight * vec3(filaments(u - DISPERSION, s, frequency, t, width),
                           filaments(u, s, frequency, t, width),
                           filaments(u + DISPERSION, s, frequency, t, width));
    total += weight;
    weight *= 0.7;
    frequency *= 2.3;
  }

  vec3 light = lobe * eye * fall * (0.15 + 0.85 * lines / total) * 1.25 * exp2(FILL - 0.5);
  float haze = lobe * fall * smoothstep(0.0, 0.3, re) * 0.8 * FILL * FILL;
  float level = dot(light, vec3(0.333));
  return toDisplay(ramp(0.0) + ramp(clamp(0.35 + 0.65 * level, 0.0, 1.0)) * light + ramp(0.55) * haze);
}

// ---- Cove: coloured pools of light drifting round the edges of a dark room ----

// The light an edge sends to a point this far inside it
float edgeLight(float inset, float reach) {
  float k = 0.25 * reach;
  return exp(-(max(inset, 0.0) + k * log(1.0 + exp(-abs(inset) / k))) / reach);
}

float edgesLight(vec2 p, vec2 halfSize, float reach) {
  vec4 e = vec4(edgeLight(halfSize.x + p.x, reach), edgeLight(halfSize.x - p.x, reach),
                edgeLight(halfSize.y + p.y, reach), edgeLight(halfSize.y - p.y, reach));
  return sqrt(dot(e, e));
}

vec3 cove(vec2 p, vec2 halfSize, float time) {
  float unit = min(halfSize.x, halfSize.y);
  vec3 pools = vec3(0.0);
  vec3 tint = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 6; i++) {
    vec2 d = (p - v_pools[i].xy) * v_pools[i].z;
    float g = exp(-dot(d, d));
    vec3 pool = POOLS[i % 3];
    pools += pool * g;
    tint += pool * (g + 0.05);
    total += g + 0.05;
  }

  vec2 q = p / unit * 0.3;
  float n1 = snoise(q + vec2(time * 0.06, -time * 0.05));
  float n2 = snoise(q + vec2(5.2 - time * 0.055, 1.3 + time * 0.06));
  float reach = unit * 0.42 * (1.0 + 0.06 * sin(time * 0.21)) * (1.0 + 0.45 * n1);
  vec3 light = tint / total * 2.9 * edgesLight(p, halfSize, reach) * exp(0.35 * n2)
             + pools * 0.8
             + RIM * 1.4 * edgesLight(p, halfSize, 0.38 * reach) * exp(0.9 * n2);
  return toDisplay(ROOM + 1.0 - exp(-light));
}

// ---- The mix ----

// Wavr's "color" blend: the hue and saturation of one layer, the lightness of the other (HSL)
vec3 colorBlend(vec3 base, vec3 tint) {
  float high = max(max(base.r, base.g), base.b);
  float low = min(min(base.r, base.g), base.b);
  float lightness = 0.5 * (high + low);
  float tintHigh = max(max(tint.r, tint.g), tint.b);
  float tintLow = min(min(tint.r, tint.g), tint.b);
  float range = tintHigh - tintLow;
  if (range < 1e-5) return vec3(lightness);
  float saturation = range / (1.0 - abs(tintHigh + tintLow - 1.0));
  float chroma = saturation * (1.0 - abs(2.0 * lightness - 1.0));
  return lightness + chroma * ((tint - tintLow) / range - 0.5);
}

void main() {
  vec2 aspect = vec2(u_size.x / u_size.y, 1.0);
  vec2 p = (gl_FragCoord.xy / u_size - 0.5) * aspect;

  // The pointer parts the strands, like a finger in water, and drags them along
  vec2 away = p - (u_pointer.xy - 0.5) * aspect;
  float near = max(1.0 - dot(away, away) / (0.26 * 0.26), 0.0);
  vec2 motion = u_pointer.zw / max(length(u_pointer.zw), 1.5);
  vec2 parted = p - (away * 0.54 + motion * 0.055) * near * near * u_presence;

  vec3 light = colorBlend(clamp(corona(parted, u_time * 0.32), 0.0, 1.0), clamp(cove(p, 0.5 * aspect, u_time * 0.5), 0.0, 1.0));

  // A trace of noise, so dark gradients don't show steps
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  color = vec4(light + (noise - 0.5) / 255.0, 1.0);
}`;

const AWAY: LightPointer = { x: 0.5, y: 0.5, velocityX: 0, velocityY: 0, presence: 0 };

// Returns the function that draws a moment of the light to the whole canvas. It
// returns false, and draws nothing, until the browser has compiled the shader.
export function createWavrLight(gl: WebGL2RenderingContext): (seconds: number, pointer?: LightPointer) => boolean {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);

  let uniforms: Record<"size" | "time" | "pointer" | "presence", WebGLUniformLocation | null> | null = null;

  return (seconds, pointer = AWAY) => {
    if (!uniforms) {
      // Asking for the result before it's ready would hold up the page
      if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      gl.useProgram(program);
      const locate = (name: string) => gl.getUniformLocation(program, name);
      uniforms = { size: locate("u_size"), time: locate("u_time"), pointer: locate("u_pointer"), presence: locate("u_presence") };
    }
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform2f(uniforms.size, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform1f(uniforms.time, seconds);
    gl.uniform4f(uniforms.pointer, pointer.x, pointer.y, pointer.velocityX, pointer.velocityY);
    gl.uniform1f(uniforms.presence, pointer.presence);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };
}
