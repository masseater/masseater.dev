import { Array as Arr, Effect, pipe } from "effect";

import type { PublishedBin } from "#/published-package/index.ts";

import { probeInstalledPackage } from "./probe-package.ts";

/** @hime5 monkey-test.probe-published-cli.concurrency */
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
