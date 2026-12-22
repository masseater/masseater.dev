import type { publicCheckouts } from "@masseater.dev/public-checkouts";
import { captured } from "@r_masseater/node-repo/process";
import { Array as Arr, Effect, FileSystem, Path, Schema, pipe } from "effect";

import { isSilent, linesOf } from "./findings.ts";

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
  const answer = yield* captured({ command: "msch", args, cwd: directory, output: "stdout" });
  if (isSilent(answer)) {
    return yield* WatchBroken.make({
      message: `msch ${Arr.join(args, " ")} failed in ${repository} without saying what it found.`,
    });
  }
  return linesOf(checkout, answer);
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
