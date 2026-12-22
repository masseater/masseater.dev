import type { publicCheckouts } from "@masseater.dev/public-checkouts";
import { run } from "@r_masseater/node-repo/process";
import { Array as Arr, Effect, FileSystem, Path, Schema, String as Str, pipe } from "effect";

import { linesOf } from "./findings.ts";

type Checkout = Effect.Success<typeof publicCheckouts>[number];

const taggedError = Schema.TaggedError;

/** @internal */
export class WatchBroken extends taggedError<WatchBroken, { readonly brand: unique symbol }>()(
  "WatchBroken",
  { message: Schema.String },
) {}

/** @hime5 upstream-check.watch.own-workflow */
const OWN_WORKFLOW = ".github/workflows/daily.yml";

/** @hime5 upstream-check.watch.commands */
const COMMANDS: readonly (readonly string[])[] = [
  ["exits"],
  ["published", "--landed"],
  ["upstream"],
  ["refs"],
];

const reported = Effect.fn(function* reported(checkout: Checkout, args: readonly string[]) {
  const { repository, directory } = checkout;
  const output = yield* run("msch", args, { cwd: directory }).pipe(
    Effect.catchTag("CommandFailed", ({ command, output: found }) => {
      if (Str.isNonEmpty(found)) {
        return Effect.succeed(found);
      }
      return WatchBroken.make({
        message: `${command} failed in ${repository} without saying what it found.`,
      });
    }),
  );
  return linesOf(checkout, output);
});

/** @internal */
export const watched = Effect.fn(function* watched(checkout: Checkout) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  if (yield* fileSystem.exists(path.join(checkout.directory, OWN_WORKFLOW))) {
    return [];
  }
  const found = yield* Effect.forEach(COMMANDS, (args) => reported(checkout, args), {
    concurrency: 1,
  });
  return pipe(found, Arr.flatten);
});
