import { Array as Arr, Effect, pipe } from "effect";
import type { HttpClient } from "effect/http";
import type { ChildProcessSpawner } from "effect/process";

import { launchBrowser } from "#/browser.ts";
import type { Finding } from "#/finding/index.ts";
import type { Target } from "#/unleash-gremlins/targets.ts";
import { unleashOrigin } from "#/unleash-gremlins/unleash-origin.ts";

/** @hime5 monkey-test.unleash-gremlins.concurrency */
const CONCURRENCY = 3;

const unleashAll = Effect.fn("monkey.gremlins")(function* unleashAll(targets: readonly Target[]) {
  const browser = yield* launchBrowser;
  const found = yield* Effect.forEach(targets, (target) => unleashOrigin({ browser, target }), {
    concurrency: CONCURRENCY,
  });
  return pipe(found, Arr.flatten);
});

/** @internal */
export const unleashGremlins = (
  targets: readonly Target[],
): Effect.Effect<
  readonly Finding[],
  never,
  ChildProcessSpawner.ChildProcessSpawner | HttpClient.HttpClient
> => Effect.scoped(unleashAll(targets));
