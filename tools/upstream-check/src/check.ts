import { CredentialsFromEnv } from "@distilled.cloud/github/Credentials";
import { publicCheckouts } from "@masseater.dev/public-checkouts";
import { Array as Arr, Console, Effect, pipe } from "effect";
import { Command } from "effect/cli";

import { WatchBroken, audited, prepared, watchedHere } from "./watch.ts";

const failWith = (
  broken: readonly Readonly<{ message: string }>[],
): Effect.Effect<void, WatchBroken> => {
  const messages = pipe(
    broken,
    Arr.map(({ message }) => message),
  );
  if (Arr.isReadonlyArrayEmpty(messages)) {
    return Effect.void;
  }
  const message = pipe(messages, Arr.join("\n"));
  return Effect.fail(WatchBroken.make({ message }));
};

const watchAll = Effect.fn(function* watchAll() {
  const checkouts = yield* publicCheckouts.pipe(Effect.flatMap(watchedHere));
  const [directories, broken] = yield* Effect.partition(checkouts, prepared, { concurrency: 1 });
  const found = yield* audited(directories);
  yield* Console.log(found);
  yield* Effect.logInfo("upstream.checked").pipe(
    Effect.annotateLogs({ repositories: directories.length }),
  );
  yield* failWith(broken);
});

/**
 * @hime5 upstream-check.check.check
 * @internal
 */
export const check = Command.make("upstream-check", {}, () => Effect.scoped(watchAll())).pipe(
  Command.provide(CredentialsFromEnv),
);
