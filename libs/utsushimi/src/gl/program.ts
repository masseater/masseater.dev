import { createProgram } from "twgl.js";

import { FRAGMENT_SHADER, VERTEX_SHADER } from "./shaders.ts";

/** @hime5 utsushimi.program.position-slot */
const POSITION_SLOT = 0;

/** @hime5 utsushimi.program.uv-slot */
const UV_SLOT = 1;

/** @hime5 utsushimi.program.uniforms */
export interface Uniforms {
  readonly view: WebGLUniformLocation | null;
  readonly texture: WebGLUniformLocation | null;
  readonly mask: WebGLUniformLocation | null;
  readonly alpha: WebGLUniformLocation | null;
  readonly mode: WebGLUniformLocation | null;
  readonly select: WebGLUniformLocation | null;
  readonly selectAlso: WebGLUniformLocation | null;
  readonly tint: WebGLUniformLocation | null;
}

const fail = (message: string): never => {
  throw new Error(message);
};

const link = (gl: WebGL2RenderingContext): WebGLProgram =>
  createProgram(gl, [VERTEX_SHADER, FRAGMENT_SHADER], {
    attribLocations: { aPos: POSITION_SLOT, aUV: UV_SLOT },
    errorCallback: fail,
  });

export const setUpProgram = (gl: WebGL2RenderingContext): Uniforms => {
  const program = link(gl);
  gl.useProgram(program);
  return {
    view: gl.getUniformLocation(program, "uView"),
    texture: gl.getUniformLocation(program, "uTex"),
    mask: gl.getUniformLocation(program, "uMask"),
    alpha: gl.getUniformLocation(program, "uAlpha"),
    mode: gl.getUniformLocation(program, "uMode"),
    select: gl.getUniformLocation(program, "uSel1"),
    selectAlso: gl.getUniformLocation(program, "uSel2"),
    tint: gl.getUniformLocation(program, "uTint"),
  };
};
