import { Array as Arr, Effect, pipe } from "effect";

import type { PublishedBin } from "#/features/probe-published-cli/model/bins.ts";

import { probeInstalledPackage } from "./probe-package.ts";

const CONCURRENCY = 3;

const probeAll = Effect.fn("monkey.cli")(function* probeAll(published: readonly PublishedBin[]) {
  const found = yield* Effect.forEach(
    published,
    (one) => Effect.scoped(probeInstalledPackage(one)),
    { concurrency: CONCURRENCY },
  );
  return pipe(found, Arr.flatten);
});

/** @internal */
export const probePublishedCli = probeAll;
