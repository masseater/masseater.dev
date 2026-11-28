import { Effect, Option, Random, pipe } from "effect";
import { FetchHttpClient } from "effect/http";
import type { HttpClient } from "effect/http";

import { loadAvatar } from "#/entities/rig/index.ts";
import type { AvatarLoadError } from "#/entities/rig/index.ts";
import { Renderer } from "#/shared/gl/index.ts";

import { Loop } from "./loop.ts";
import { Query } from "./query.ts";
import { Wiring } from "./senses.ts";
import { Stage } from "./setup.ts";
import { ViewerError } from "./viewer-error.ts";

const CANVAS = "#view";

const rendererOf = (): Effect.Effect<Renderer, ViewerError> =>
  pipe(
    Option.fromNullishOr(document.querySelector<HTMLCanvasElement>(CANVAS)),
    Effect.fromOption,
    Effect.mapBoth({
      onFailure: () => ViewerError.make({ reason: `no ${CANVAS} canvas on the page` }),
      onSuccess: (canvas) => {
        const renderer = new Renderer(canvas);
        renderer.resize();
        return renderer;
      },
    }),
  );

const run = Effect.fn("startViewer")(function* run(search: string) {
  const query = Query.parse(search);
  const avatar = yield* loadAvatar({ assets: query.assets, name: query.model });
  const renderer = yield* rendererOf();
  const random = yield* Random.Random;
  const staged = Stage.stage(avatar, { query, renderer, draw: () => random.nextDoubleUnsafe() });
  const puppet = yield* Effect.mapError(Effect.fromOption(staged.puppet), () =>
    ViewerError.make({ reason: `the model ${query.model} has no key eyes, key mouth or masks` }),
  );
  const { director } = staged;
  const senses = Loop.begin(query, { director, puppet });
  Object.assign(globalThis, { __ready: true });
  yield* pipe(Wiring.wire(senses, { query, director }), Effect.scoped, Effect.forkDetach);
});

const launch = (
  program: Effect.Effect<unknown, AvatarLoadError | ViewerError, HttpClient.HttpClient>,
): Promise<void> =>
  Effect.runPromise(pipe(program, Effect.asVoid, Effect.provide(FetchHttpClient.layer)));

export interface ViewerStart {
  readonly search: string;
  readonly draw?: () => number;
}

const randomOf = (draw: () => number): Random.Random => ({
  nextDoubleUnsafe: draw,
  nextIntUnsafe: () => Math.floor(draw() * Number.MAX_SAFE_INTEGER),
});

export const startViewer = (start: ViewerStart): Promise<void> =>
  launch(
    Option.match(Option.fromNullishOr(start.draw), {
      onNone: () => run(start.search),
      onSome: (draw) =>
        pipe(run(start.search), Effect.provideService(Random.Random, randomOf(draw))),
    }),
  );
