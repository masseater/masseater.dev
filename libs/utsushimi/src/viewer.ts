import { Effect, Option, Random, pipe } from "effect";
import { FetchHttpClient } from "effect/http";
import type { HttpClient } from "effect/http";

import { Renderer } from "#/gl/index.ts";
import { loadAvatar } from "#/rig/index.ts";
import type { AvatarLoadError } from "#/rig/index.ts";

import { Console } from "./console.ts";
import { Loop } from "./loop.ts";
import { Query } from "./query.ts";
import { Stage } from "./setup.ts";
import { ViewerError } from "./viewer-error.ts";

/** @hime5 utsushimi.viewer.canvas */
const CANVAS = "#view";

/** @hime5 utsushimi.viewer.surface */
interface Surface {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: Renderer;
}

const surfaceOf = (): Effect.Effect<Surface, ViewerError> =>
  pipe(
    Option.fromNullishOr(document.querySelector<HTMLCanvasElement>(CANVAS)),
    Effect.fromOption,
    Effect.mapBoth({
      onFailure: () => ViewerError.make({ reason: `no ${CANVAS} canvas on the page` }),
      onSuccess: (canvas) => {
        const renderer = new Renderer(canvas);
        renderer.resize();
        return { canvas, renderer };
      },
    }),
  );

const run = Effect.fn("startViewer")(function* run(search: string) {
  const query = Query.parse(search);
  const avatar = yield* loadAvatar({ assets: query.assets, name: query.model });
  const { canvas, renderer } = yield* surfaceOf();
  const random = yield* Random.Random;
  const staged = Stage.stage(avatar, { query, renderer, draw: () => random.nextDoubleUnsafe() });
  const puppet = yield* staged.puppet.pipe(
    Effect.fromOption,
    Effect.mapError(() =>
      ViewerError.make({ reason: `the model ${query.model} has no key eyes, key mouth or masks` }),
    ),
  );
  const { senses, panel } = yield* Console.open(staged, { avatar, puppet, query, canvas });
  Loop.begin(query, { director: staged.director, puppet, senses, panel });
  Object.assign(globalThis, { __ready: true });
});

const launch = (
  program: Effect.Effect<unknown, AvatarLoadError | ViewerError, HttpClient.HttpClient>,
): Promise<void> =>
  Effect.runPromise(pipe(program, Effect.asVoid, Effect.provide(FetchHttpClient.layer)));

/** @hime5 utsushimi.viewer.viewer-start */
export interface ViewerStart {
  readonly search: string;
  readonly draw?: () => number;
}

const randomOf = (draw: () => number): Random.Random => ({
  nextDoubleUnsafe: draw,
  nextIntUnsafe: () => Math.floor(draw() * Number.MAX_SAFE_INTEGER),
});

export const startViewer = (start: ViewerStart): Promise<void> =>
  Option.fromNullishOr(start.draw).pipe(
    Option.match({
      onNone: () => run(start.search),
      onSome: (draw) =>
        pipe(run(start.search), Effect.provideService(Random.Random, randomOf(draw))),
    }),
    launch,
  );
