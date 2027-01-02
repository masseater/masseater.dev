import { Array as Arr, Clock, Effect } from "effect";

import { repositoryOf } from "#/api/index.ts";
import type { Repository } from "#/api/index.ts";

import { sinceDays } from "./since-days.ts";

/**
 * @hime5 work-metrics.repositories.window
 * @internal
 */
export type Window = Readonly<{ repo: readonly string[]; days: number }>;

/** @internal */
export const acrossRepositories = <Found, Failure, Services>(
  collect: (
    repository: Repository,
    since: number,
  ) => Effect.Effect<readonly Found[], Failure, Services>,
): ((window: Window) => Effect.Effect<readonly Found[], Failure, Services>) =>
  Effect.fn(function* across({
    repo,
    days,
  }: Window): Effect.fn.Return<readonly Found[], Failure, Services> {
    const now = yield* Clock.currentTimeMillis;
    const since = sinceDays(days)(now);
    const found = yield* Effect.forEach(repo, (name) => collect(repositoryOf(name), since), {
      concurrency: 1,
    });
    return Arr.flatten(found);
  });
