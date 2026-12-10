import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import type { Pass } from "#/dance-effect/index.ts";

import type { Fn } from "./fn.ts";
import { contextOf, link, makeBuffer, makeQuad, makeTexture } from "./gl.ts";
import type { Buffer, Gl, Size } from "./gl.ts";

/** @hime5 portfolio.renderer.quad-vertices */
const QUAD_VERTICES = 4;

/** @hime5 portfolio.renderer.origin */
const ORIGIN = 0;

/** @hime5 portfolio.renderer.pose-points */
export const POSE_POINTS = 33;

/** @hime5 portfolio.renderer.pose-fields */
export const POSE_FIELDS = 4;

/** @hime5 portfolio.renderer.bands */
export const BANDS = 8;

/** @hime5 portfolio.renderer.text-rows */
export const TEXT_ROWS = 8;

/** @hime5 portfolio.renderer.ping-pong */
const PING_PONG = 2;

/** @hime5 portfolio.renderer.single */
const SINGLE = 1;

/** @hime5 portfolio.renderer.next */
const NEXT = 1;

/** @hime5 portfolio.renderer.first-tick */
const FIRST_TICK = 0;

/** @hime5 portfolio.renderer.units */
const UNITS = { dance: 0, history: 1, glyphs: 2 } as const;

/** @hime5 portfolio.renderer.first-input-unit */
const FIRST_INPUT_UNIT = 3;

export const emptyPose = (): Float32Array => new Float32Array(POSE_POINTS * POSE_FIELDS);

/** @hime5 portfolio.dance-stage.renderer.frame */
export type Frame = Readonly<{
  time: number;
  frame: number;
  pose: Float32Array;
  level: number;
  bands: Float32Array;
  beat: number;
  beatCount: number;
}>;

/** @hime5 portfolio.dance-stage.renderer.asset */
export type Asset = "history" | "glyphs";

/** @hime5 portfolio.dance-stage.renderer.source */
export type Source = HTMLImageElement | HTMLCanvasElement;

/** @hime5 portfolio.dance-stage.renderer.stage */
type Stage = Readonly<{ pass: Pass; program: WebGLProgram; buffers: readonly Buffer[] }>;

/** @hime5 portfolio.dance-stage.renderer.context */
type Context = Readonly<{
  gl: Gl;
  size: Size;
  quad: WebGLBuffer;
  textures: Readonly<Record<keyof typeof UNITS, WebGLTexture>>;
  textWidths: Float32Array;
  lastPose: Float32Array;
  stages: readonly Stage[];
  clock: { tick: number };
}>;

/** @hime5 portfolio.dance-stage.renderer.renderer */
export type Renderer = Readonly<{
  draw: Fn<Readonly<{ video: HTMLVideoElement; frame: Frame }>, void>;
  upload: Fn<Readonly<{ asset: Asset; source: Source }>, void>;
  setTextWidths: Fn<readonly number[], void>;
  dispose: () => void;
}>;

/** @hime5 portfolio.dance-stage.renderer.uniform-input */
type UniformInput = Readonly<{ location: WebGLUniformLocation; texture: WebGLTexture }>;

/** @hime5 portfolio.dance-stage.renderer.stage-input */
type StageInput = Readonly<{ context: Context; stage: Stage; index: number; frame: Frame }>;

const buffersOf: Fn<Readonly<{ gl: Gl; pass: Pass; size: Size }>, readonly Buffer[]> = ({
  gl,
  pass,
  size,
}) => {
  if (Option.isNone(pass.target)) {
    return [];
  }
  if (pass.persistent) {
    return Arr.makeBy(PING_PONG, () => makeBuffer({ gl, size }));
  }
  return [makeBuffer({ gl, size })];
};

const writeBuffer: Fn<Readonly<{ stage: Stage; tick: number }>, Option.Option<Buffer>> = ({
  stage,
  tick,
}) => Arr.get(stage.buffers, tick % Math.max(stage.buffers.length, SINGLE));

const readBuffer: Fn<
  Readonly<{ stage: Stage; tick: number; previous: boolean }>,
  Option.Option<Buffer>
> = ({ stage, tick, previous }) => {
  if (stage.pass.persistent && previous) {
    return Arr.get(stage.buffers, (tick + NEXT) % PING_PONG);
  }
  return writeBuffer({ stage, tick });
};

const inputsOf: Fn<StageInput, readonly UniformInput[]> = ({
  context: { gl, stages, clock },
  stage: { program },
  index,
}) =>
  pipe(
    stages,
    Arr.flatMap((other, position) =>
      pipe(
        Option.all({
          name: other.pass.target,
          buffer: readBuffer({ stage: other, tick: clock.tick, previous: position >= index }),
        }),
        Option.flatMap(({ name, buffer }) =>
          pipe(
            Option.fromNullishOr(gl.getUniformLocation(program, name)),
            Option.map((location) => ({ location, texture: buffer.texture })),
          ),
        ),
        Option.toArray,
      ),
    ),
  );

const bindInputs: Fn<StageInput, void> = (input) => {
  const { gl } = input.context;
  for (const [offset, { location, texture }] of inputsOf(input).entries()) {
    const unit = FIRST_INPUT_UNIT + offset;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(location, unit);
  }
};

const setSamplers: Fn<StageInput, void> = ({
  context: { gl, size, textWidths },
  stage: { program },
}) => {
  gl.uniform1i(gl.getUniformLocation(program, "dance"), UNITS.dance);
  gl.uniform1i(gl.getUniformLocation(program, "history"), UNITS.history);
  gl.uniform1i(gl.getUniformLocation(program, "glyphs"), UNITS.glyphs);
  gl.uniform2f(gl.getUniformLocation(program, "resolution"), ...size);
  gl.uniform1fv(gl.getUniformLocation(program, "textWidth"), textWidths);
};

const setFrame: Fn<StageInput, void> = ({
  context: { gl, lastPose },
  stage: { program },
  frame,
}) => {
  gl.uniform1f(gl.getUniformLocation(program, "time"), frame.time);
  gl.uniform4fv(gl.getUniformLocation(program, "lastPose"), lastPose);
  gl.uniform1f(gl.getUniformLocation(program, "frame"), frame.frame);
  gl.uniform4fv(gl.getUniformLocation(program, "pose"), frame.pose);
  gl.uniform1f(gl.getUniformLocation(program, "level"), frame.level);
  gl.uniform1fv(gl.getUniformLocation(program, "bands"), frame.bands);
  gl.uniform1f(gl.getUniformLocation(program, "beat"), frame.beat);
  gl.uniform1f(gl.getUniformLocation(program, "beatCount"), frame.beatCount);
};

const drawStage: Fn<StageInput, void> = (input) => {
  const { gl, size, clock } = input.context;
  const target = pipe(
    writeBuffer({ stage: input.stage, tick: clock.tick }),
    Option.map(({ framebuffer }) => framebuffer),
    Option.getOrNull,
  );
  gl.useProgram(input.stage.program);
  setSamplers(input);
  setFrame(input);
  bindInputs(input);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.viewport(ORIGIN, ORIGIN, ...size);
  gl.drawArrays(gl.TRIANGLE_STRIP, ORIGIN, QUAD_VERTICES);
};

const bindTexture: Fn<Readonly<{ gl: Gl; unit: number; texture: WebGLTexture }>, void> = ({
  gl,
  unit,
  texture,
}) => {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
};

const bindTextures: Fn<Context, void> = ({ gl, textures }) => {
  bindTexture({ gl, unit: UNITS.dance, texture: textures.dance });
  bindTexture({ gl, unit: UNITS.history, texture: textures.history });
  bindTexture({ gl, unit: UNITS.glyphs, texture: textures.glyphs });
};

const upload: Fn<Readonly<{ context: Context; unit: number; source: TexImageSource }>, void> = ({
  context: { gl },
  unit,
  source,
}) => {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.texImage2D(gl.TEXTURE_2D, ORIGIN, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
};

const draw: Fn<Readonly<{ context: Context; video: HTMLVideoElement; frame: Frame }>, void> = ({
  context,
  video,
  frame,
}) => {
  bindTextures(context);
  upload({ context, unit: UNITS.dance, source: video });
  if (context.clock.tick === FIRST_TICK) {
    context.lastPose.set(frame.pose);
  }
  for (const [index, stage] of context.stages.entries()) {
    drawStage({ context, stage, index, frame });
  }
  context.lastPose.set(frame.pose);
  context.clock.tick += NEXT;
};

const dispose: Fn<Context, void> = ({ gl, stages, textures, quad }) => {
  for (const { program, buffers } of stages) {
    gl.deleteProgram(program);
    for (const { framebuffer, texture } of buffers) {
      gl.deleteFramebuffer(framebuffer);
      gl.deleteTexture(texture);
    }
  }
  for (const texture of Rec.values(textures)) {
    gl.deleteTexture(texture);
  }
  gl.deleteBuffer(quad);
};

const contextFor: Fn<Readonly<{ canvas: HTMLCanvasElement; passes: readonly Pass[] }>, Context> = ({
  canvas,
  passes,
}) => {
  const gl = contextOf(canvas);
  const size: Size = [canvas.width, canvas.height];
  return {
    gl,
    size,
    quad: makeQuad(gl),
    textures: { dance: makeTexture(gl), history: makeTexture(gl), glyphs: makeTexture(gl) },
    textWidths: new Float32Array(TEXT_ROWS),
    lastPose: emptyPose(),
    stages: pipe(
      passes,
      Arr.map((pass) => ({
        pass,
        program: link({ gl, frag: pass.frag }),
        buffers: buffersOf({ gl, pass, size }),
      })),
    ),
    clock: { tick: FIRST_TICK },
  };
};

export const createRenderer: Fn<
  Readonly<{ canvas: HTMLCanvasElement; passes: readonly Pass[] }>,
  Renderer
> = (input) => {
  const context = contextFor(input);
  return {
    draw: ({ video, frame }): void => {
      draw({ context, video, frame });
    },
    upload: ({ asset, source }): void => {
      bindTexture({ gl: context.gl, unit: UNITS[asset], texture: context.textures[asset] });
      upload({ context, unit: UNITS[asset], source });
    },
    setTextWidths: (widths): void => {
      context.textWidths.set(Arr.take(widths, TEXT_ROWS));
    },
    dispose: (): void => {
      dispose(context);
    },
  };
};

export const emptyBands = (): Float32Array => new Float32Array(BANDS);
