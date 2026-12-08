import tscWasm from "@typescript/typescript-wasip1-wasm/lib/tsc.wasm?url";
import { wrap } from "comlink";
import type { Remote } from "comlink";
import { Effect } from "effect";
import type { Scope } from "effect";

import type { CheckerWorker } from "./checker-runner.ts";
import { GENERATED_PATH } from "./editors.ts";

/** @hime5 rpp-kit-demo.checker-thread.spawn */
const spawn = Effect.acquireRelease(
  Effect.sync(
    () => new Worker(new URL("./checker-runner.ts", import.meta.url), { type: "module" }),
  ),
  (thread) =>
    Effect.sync(() => {
      thread.terminate();
    }),
).pipe(Effect.map((thread) => wrap<CheckerWorker>(thread)));

const prepare = (worker: Remote<CheckerWorker>, code: string): Effect.Effect<void> =>
  Effect.promise(() => worker.initialize(tscWasm)).pipe(
    Effect.andThen(Effect.promise(() => worker.updateFile({ path: GENERATED_PATH, code }))),
  );

export const checkerThread = (
  code: string,
): Effect.Effect<Remote<CheckerWorker>, never, Scope.Scope> =>
  spawn.pipe(Effect.tap((worker) => prepare(worker, code)));
