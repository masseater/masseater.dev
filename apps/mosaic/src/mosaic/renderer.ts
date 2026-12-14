import { themeColors } from "@masseater.dev/plover/ui";
import { Effect, Option } from "effect";

import { createGpuRenderer } from "./gpu-renderer.ts";
import { drawScene, isFading } from "./render.ts";
import type { Renderer, Target } from "./renderer-contract.ts";

const canvasRenderer = (canvas: HTMLCanvasElement, accent: string): Option.Option<Renderer> =>
  Option.map(Option.fromNullishOr(canvas.getContext("2d")), (context) => ({
    draw: (frame): void => {
      drawScene({ ...frame, context, accent });
    },
    animating: isFading,
    prepare: () => Effect.void,
  }));

const fallback = ({ canvas, signal }: Target, accent: string): Option.Option<Renderer> => {
  if (signal.aborted) {
    return Option.none();
  }
  return canvasRenderer(canvas, accent);
};

export const createRenderer = (target: Target): Effect.Effect<Option.Option<Renderer>> => {
  const accent = themeColors(target.canvas).colors.primary;
  return Effect.map(createGpuRenderer({ ...target, accent }), (gpu) =>
    Option.orElse(gpu, () => fallback(target, accent)),
  );
};
