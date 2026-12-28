import type { publicCheckouts } from "@masseater.dev/public-checkouts";
import { run } from "@r_masseater/node-repo/process";
import { Array as Arr, Effect, FileSystem, Path, Schema, String as Str, pipe } from "effect";

type Checkout = Effect.Success<typeof publicCheckouts>[number];

const taggedError = Schema.TaggedError;

/** @internal */
export class WatchBroken extends taggedError<WatchBroken, { readonly brand: unique symbol }>()(
  "WatchBroken",
  { message: Schema.String },
) {}

/** @hime5 upstream-check.watch.own-workflow */
const OWN_WORKFLOW = ".github/workflows/daily.yml";

/** @hime5 upstream-check.watch.manifest */
const MANIFEST = "package.json";

/** @hime5 upstream-check.watch.full-history */
const FULL_HISTORY = ["fetch", "--quiet", "--filter=blob:none", "--unshallow", "origin"];

const isWatchedHere = Effect.fn(function* isWatchedHere({ directory }: Checkout) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  return !(yield* fileSystem.exists(path.join(directory, OWN_WORKFLOW)));
});

/** @internal */
export const watchedHere = (
  checkouts: readonly Checkout[],
): Effect.Effect<
  readonly Checkout[],
  Effect.Error<ReturnType<typeof isWatchedHere>>,
  Effect.Services<ReturnType<typeof isWatchedHere>>
> => Effect.filter(checkouts, isWatchedHere, { concurrency: "unbounded" });

/** @internal */
export const prepared = Effect.fn(
  function* prepared({ directory }: Checkout) {
    const fileSystem = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    yield* run("git", FULL_HISTORY, { cwd: directory });
    if (yield* fileSystem.exists(path.join(directory, MANIFEST))) {
      yield* run("vp", ["install", "--frozen-lockfile"], { cwd: directory });
    }
    return directory;
  },
  (preparing, { repository }) =>
    preparing.pipe(
      Effect.catchTag("CommandFailed", ({ command, output }) =>
        WatchBroken.make({ message: `${command} failed in ${repository}: ${output}` }),
      ),
    ),
);

const audit = (
  directories: readonly string[],
  parent: string,
): Effect.Effect<string, WatchBroken, Effect.Services<ReturnType<typeof run>>> =>
  run("msch", ["audit", ...directories], { cwd: parent }).pipe(
    Effect.catchTag("CommandFailed", ({ output }) => {
      if (Str.isNonEmpty(output)) {
        return Effect.succeed(output);
      }
      return WatchBroken.make({ message: "msch audit failed without saying what it found." });
    }),
  );

/** @internal */
export const audited = Effect.fn(function* audited(directories: readonly string[]) {
  const path = yield* Path.Path;
  return yield* pipe(
    directories,
    Arr.match({
      onEmpty: () => Effect.succeed(""),
      onNonEmpty: (found) => audit(found, path.dirname(Arr.headNonEmpty(found))),
    }),
  );
});
