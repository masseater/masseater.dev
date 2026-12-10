import { Array, Effect, Option, pipe } from "effect";

import { acquireGpu } from "./gpu-device.ts";
import type { Gpu } from "./gpu-device.ts";
import { drawGpuFrame, isIntro } from "./gpu-frame.ts";
import type { Bound, Color } from "./gpu-frame.ts";
import { cellsBuffer, createPipelines } from "./gpu-pipelines.ts";
import type { Pipelines } from "./gpu-pipelines.ts";
import { createTextures } from "./gpu-textures.ts";
import type { Textures } from "./gpu-textures.ts";
import type { Renderer, Target } from "./renderer-contract.ts";
import type { Sprites } from "./sprites.ts";

/** @hime5 mosaic.gpu-renderer.channel */
const CHANNEL = 255;

/** @hime5 mosaic.gpu-renderer.one-pixel */
const ONE_PIXEL = 1;

/** @hime5 mosaic.gpu-renderer.origin */
const ORIGIN = 0;

/** @hime5 mosaic.gpu-renderer.overview */
const OVERVIEW = 0;

/** @hime5 mosaic.gpu-renderer.opaque */
const OPAQUE = 1;

/** @hime5 mosaic.gpu-renderer.fallback */
const FALLBACK: Color = [ORIGIN, ORIGIN, ORIGIN, OPAQUE];

/** @hime5 mosaic.gpu-renderer.parts */
interface Parts {
  readonly gpu: Gpu;
  readonly pipelines: Pipelines;
  readonly textures: Textures;
  readonly blank: GPUBindGroup;
  readonly cells: GPUBuffer;
  readonly accent: Color;
}

const parseColor = (css: string): Color =>
  Option.match(Option.fromNullishOr(new OffscreenCanvas(ONE_PIXEL, ONE_PIXEL).getContext("2d")), {
    onNone: () => FALLBACK,
    onSome: (context) => {
      context.fillStyle = css;
      context.fillRect(ORIGIN, ORIGIN, ONE_PIXEL, ONE_PIXEL);
      const [red = ORIGIN, green = ORIGIN, blue = ORIGIN, alpha = CHANNEL] = context.getImageData(
        ORIGIN,
        ORIGIN,
        ONE_PIXEL,
        ONE_PIXEL,
      ).data;
      const opacity = alpha / CHANNEL;
      return [
        (red / CHANNEL) * opacity,
        (green / CHANNEL) * opacity,
        (blue / CHANNEL) * opacity,
        opacity,
      ];
    },
  });

const blankGroup = (gpu: Gpu, pipelines: Pipelines): GPUBindGroup =>
  pipelines.drawGroup(
    gpu.device.createTexture({
      size: [ONE_PIXEL, ONE_PIXEL],
      format: "rgba8unorm",
      usage: GPUTextureUsage.TEXTURE_BINDING,
    }),
  );

const partsOf = (gpu: Gpu, target: Readonly<Target & { accent: string }>): Parts => {
  const pipelines = createPipelines(gpu);
  return {
    gpu,
    pipelines,
    textures: createTextures({ device: gpu.device, pipelines, onReady: target.onReady }),
    blank: blankGroup(gpu, pipelines),
    cells: cellsBuffer({ device: gpu.device, cells: target.cells }),
    accent: parseColor(target.accent),
  };
};

const overviewImage = (sprites: Sprites): Option.Option<HTMLImageElement> =>
  sprites.block({ sheet: OVERVIEW, column: ORIGIN, row: ORIGIN, request: true });

const bindOverview = (parts: Parts, sprites: Sprites): Effect.Effect<Bound> =>
  Effect.gen(function* bind() {
    yield* pipe(
      overviewImage(sprites),
      Option.toArray,
      Array.map(parts.textures.ensure),
      Effect.all,
    );
    return {
      ...parts,
      frameGroup: parts.pipelines.frameGroup(parts.cells),
    };
  });

const rendererOf = (parts: Parts): Renderer => {
  let bound = Option.none<Bound>();
  let number = ORIGIN;
  return {
    draw: (frame): void => {
      number += ONE_PIXEL;
      if (Option.isSome(bound)) {
        drawGpuFrame({ bound: bound.value, frame: { ...frame, number } });
      }
    },
    animating: (now) => (scene) => isIntro({ scene, now }),
    prepare: (sprites) =>
      Effect.map(bindOverview(parts, sprites), (ready) => {
        bound = Option.some(ready);
      }),
  };
};

export const createGpuRenderer = (
  target: Readonly<Target & { accent: string }>,
): Effect.Effect<Option.Option<Renderer>> =>
  Effect.map(
    acquireGpu(target),
    Option.map((gpu) => rendererOf(partsOf(gpu, target))),
  );
