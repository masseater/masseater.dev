import { Effect, Option, Record as Rec, String as Str, pipe } from "effect";

import type { GpuEffect } from "#/shared/dance-effect/index.ts";

/** @hime5 portfolio.effects.shader-dir */
const SHADER_DIR = "../shaders/";

/** @hime5 portfolio.effects.extension */
const EXTENSION = ".frag";

/** @hime5 portfolio.effects.loaders */
const loaders = pipe(
  import.meta.glob<string>("../shaders/*.frag", { query: "?raw", import: "default" }),
  Rec.mapKeys((path) => pipe(path, Str.slice(SHADER_DIR.length, -EXTENSION.length))),
);

/** @hime5 portfolio.effects.gpu-loaders */
const gpuLoaders = pipe(
  import.meta.glob<GpuEffect>("../shaders/*.frag", {
    query: "?webgpu",
    import: "default",
  }),
  Rec.mapKeys((path) => pipe(path, Str.slice(SHADER_DIR.length, -EXTENSION.length))),
);

export const effectLoader = (slug: string): Option.Option<Effect.Effect<string>> =>
  Option.map(Rec.get(loaders, slug), (load) => Effect.promise(load));

export const loadGpuEffect = (slug: string): Effect.Effect<Option.Option<GpuEffect>> =>
  Option.match(Rec.get(gpuLoaders, slug), {
    onNone: () => Effect.succeedNone,
    onSome: (load) => Effect.promise(load).pipe(Effect.asSome),
  });
