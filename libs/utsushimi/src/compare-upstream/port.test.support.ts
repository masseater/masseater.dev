import { Effect, Option, Record as Rec, pipe } from "effect";

import { HARNESS_SEED, seededDraw } from "#/seeded.test.support.ts";

/** @hime5 utsushimi.port.test.support.started */
const STARTED = "started";

/** @hime5 utsushimi.port.test.support.viewer */
interface Viewer {
  readonly startViewer: (start: {
    readonly search: string;
    readonly draw: () => number;
  }) => Promise<void>;
}

const fail = (reason: string): Effect.Effect<string> =>
  Effect.sync(() => {
    Object.assign(globalThis, { __failed: reason });
    return reason;
  });

const start = (viewer: Viewer): Effect.Effect<string> =>
  pipe(
    Effect.tryPromise({
      try: () => viewer.startViewer({ search: location.search, draw: seededDraw(HARNESS_SEED) }),
      catch: String,
    }),
    Effect.as(STARTED),
    Effect.matchEffect({
      onSuccess: Effect.succeed,
      onFailure: (reason) => fail(`the port viewer failed: ${reason}`),
    }),
  );

/** @hime5 utsushimi.port.test.support.viewers */
const viewers = import.meta.glob<Viewer>("/src/viewer.ts", { eager: true });

pipe(
  Rec.values(viewers),
  Option.fromIterable,
  Option.match({
    onNone: () => fail("the port viewer src/viewer.ts does not exist yet"),
    onSome: start,
  }),
  Effect.runFork,
);
