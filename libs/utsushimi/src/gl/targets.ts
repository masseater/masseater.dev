import { Option } from "effect";

import { ONE, ZERO } from "#/consts.ts";

import { NO_PIXELS } from "./unbound.ts";

/** @hime5 utsushimi.targets.level */
const LEVEL = 0;

/** @hime5 utsushimi.targets.max-pixel-ratio */
const MAX_PIXEL_RATIO = 2;

/** @hime5 utsushimi.targets.smallest */
const SMALLEST = 2;

/** @hime5 utsushimi.targets.target */
export interface Target {
  readonly texture: WebGLTexture;
  readonly framebuffer: WebGLFramebuffer;
}

/** @hime5 utsushimi.targets.size */
export interface Size {
  readonly width: number;
  readonly height: number;
}

const clampTexture = (gl: WebGL2RenderingContext, minify: number): void => {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minify);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
};

const createTarget = (gl: WebGL2RenderingContext): Target => ({
  texture: gl.createTexture(),
  framebuffer: gl.createFramebuffer(),
});

const allocateTarget = (gl: WebGL2RenderingContext, target: Target, size: Size): void => {
  gl.bindTexture(gl.TEXTURE_2D, target.texture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    LEVEL,
    gl.RGBA,
    size.width,
    size.height,
    ZERO,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    NO_PIXELS,
  );
  clampTexture(gl, gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    target.texture,
    LEVEL,
  );
};

const windowPixels = (): Size => {
  const ratio = Math.min(devicePixelRatio || ONE, MAX_PIXEL_RATIO);
  return {
    width: Math.max(SMALLEST, Math.round(innerWidth * ratio)),
    height: Math.max(SMALLEST, Math.round(innerHeight * ratio)),
  };
};

const contextOf = (canvas: HTMLCanvasElement): WebGL2RenderingContext =>
  Option.getOrThrowWith(
    Option.fromNullishOr(
      canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true }),
    ),
    () => new Error("WebGL2 is not available"),
  );

/** @hime5 utsushimi.targets.targets */
export const Targets = {
  clampTexture,
  create: createTarget,
  allocate: allocateTarget,
  windowPixels,
  contextOf,
};
