import { Effect, pipe } from "effect";

import { startViewer } from "#/viewer.ts";

import { HARNESS_SEED, seededDraw } from "./seeded-draw.ts";

const fail = (reason: string): Effect.Effect<void> =>
  Effect.sync(() => {
    Object.assign(globalThis, { __failed: `the port viewer failed: ${reason}` });
  });

pipe(
  Effect.tryPromise({
    try: () => startViewer({ search: location.search, draw: seededDraw(HARNESS_SEED) }),
    catch: String,
  }),
  Effect.matchEffect({ onSuccess: () => Effect.void, onFailure: fail }),
  Effect.runFork,
);
