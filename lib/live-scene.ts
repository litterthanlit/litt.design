// What the homepage's live covers have in common. A scene is one module that draws
// a project's picture at any moment. components/live-cover.tsx runs it on the page,
// and scripts/covers/build.mjs draws the still cover with the same code.

// Where the pointer is, 0 to 1 across the picture with y up, and how much it's
// there: presence eases between 0 and 1 as it comes and goes
export type Pointer = { x: number; y: number; presence: number };

export type LiveScene = {
  // Where the clock starts. The cover is this moment, so the picture starts moving
  // from the one that's already there.
  START_SECONDS: number;
  // The most pixels it needs for each CSS pixel
  DENSITY: number;
  // Returns the function that draws a moment to the whole canvas. That returns
  // false, and draws nothing, until the browser has compiled the shaders.
  createScene: (gl: WebGL2RenderingContext) => (seconds: number, pointer?: Pointer) => boolean;
};

export const AWAY: Pointer = { x: 0.5, y: 0.5, presence: 0 };

// Compiles a program without holding up the page. The function it returns gives the
// program and its uniforms by name, or null until they're ready.
export function createProgram<Name extends string>(gl: WebGL2RenderingContext, vertex: string, fragment: string, names: readonly Name[]) {
  type Ready = { program: WebGLProgram } & Record<Name, WebGLUniformLocation | null>;
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\nprecision highp int;\n${source}`);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);

  let ready: Ready | null = null;
  return () => {
    if (ready) return ready;
    // Asking for the result before it's there would hold up the page
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return null;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    ready = { program, ...Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) } as Ready;
    return ready;
  };
}
