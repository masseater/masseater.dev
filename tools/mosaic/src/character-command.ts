import { mustSucceed, succeeds, warn, writeOutputs } from "@r_masseater/node-repo/github-workflow";
import { runMain } from "@r_masseater/node-repo/node-main";
import { Config, Duration, Effect, FileSystem, Option, Path, pipe } from "effect";

/** @hime5 mosaic.character-command.cache */
const CACHE = "tools/mosaic/.cache";

/** @hime5 mosaic.character-command.persist */
const PERSIST = "tools/mosaic/.persist";

/** @hime5 mosaic.character-command.mosaic */
const MOSAIC = "target/release/mosaic";

const inRepository = Effect.fn("inRepository")(function* inRepository(file: string) {
  const path = yield* Path.Path;
  return path.resolve(import.meta.dirname, "..", "..", "..", "..", file);
});

/** @hime5 mosaic.character-command.stagger-slots */
const STAGGER_SLOTS = 6;

/** @hime5 mosaic.character-command.stagger-seconds */
const STAGGER_SECONDS = 30;

/** @hime5 mosaic.character-command.songs-minutes */
const SONGS_MINUTES = 180;

/** @hime5 mosaic.character-command.build-minutes */
const BUILD_MINUTES = 300;

/** @hime5 mosaic.character-command.pooled */
const POOLED = [
  "small",
  "target.png",
  "vocadb/songs.json",
  "vocadb/progress.json",
  "thumbs.json",
  "niconico-og.json",
];

/** @hime5 mosaic.character-command.steps */
const STEPS = ["pool", "solve", "site"];

/** @hime5 mosaic.character-command.first-job */
const FIRST_JOB = 0;

const copied = Effect.fn("copied")(function* copied(from: string, to: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* Effect.forEach(
    POOLED,
    (name) =>
      Effect.gen(function* entry() {
        const source = path.join(from, name);
        const present = yield* fs.exists(source);
        if (present) {
          const target = path.join(to, name);
          yield* fs.makeDirectory(path.dirname(target), { recursive: true });
          yield* fs.copy(source, target, { overwrite: true });
        }
      }),
    { concurrency: 1, discard: true },
  );
});

const directoriesOf = Effect.fn("directoriesOf")(function* directoriesOf(slug: string) {
  const path = yield* Path.Path;
  const cache = yield* inRepository(CACHE);
  const persist = yield* inRepository(PERSIST);
  return { cache: path.join(cache, slug), persist: path.join(persist, slug) };
});

type Outcome = "built" | "failed" | "timedOut";

/** @hime5 mosaic.character-command.built */
const BUILT = "built" satisfies Outcome;

/** @hime5 mosaic.character-command.failed */
const FAILED = "failed" satisfies Outcome;

/** @hime5 mosaic.character-command.timed-out */
const TIMED_OUT = "timedOut" satisfies Outcome;

const fetchSongs = Effect.fn("fetchSongs")(function* fetchSongs(mosaic: string, slug: string) {
  const fetched = yield* succeeds({ command: mosaic, args: ["songs", slug] }).pipe(
    Effect.timeoutOption(Duration.minutes(SONGS_MINUTES)),
  );
  const outcome = Option.match(fetched, {
    onNone: () => Option.some(TIMED_OUT),
    onSome: (done) => Option.liftPredicate(FAILED, () => !done),
  });
  if (Option.isSome(outcome)) {
    yield* warn(
      `The songs of ${slug} were not all fetched, so the pool waits for the next run, which resumes from what was fetched`,
    );
  }
  return outcome;
});

const build = Effect.fn("build")(function* build(slug: string) {
  const mosaic = yield* inRepository(MOSAIC);
  const jobIndex = yield* Config.Int("JOB_INDEX").pipe(Config.withDefault(FIRST_JOB));
  yield* Effect.sleep(Duration.seconds((jobIndex % STAGGER_SLOTS) * STAGGER_SECONDS));
  const stopped = yield* fetchSongs(mosaic, slug);
  if (Option.isSome(stopped)) {
    return stopped.value;
  }
  yield* Effect.forEach(STEPS, (step) => mustSucceed({ command: mosaic, args: [step, slug] }), {
    concurrency: 1,
    discard: true,
  });
  return BUILT;
});

const buildWithinBudget = Effect.fn("buildWithinBudget")(function* buildWithinBudget(slug: string) {
  const outcome = yield* build(slug).pipe(Effect.timeoutOption(Duration.minutes(BUILD_MINUTES)));
  if (Option.isNone(outcome)) {
    yield* warn(
      `The build of ${slug} did not finish in ${String(BUILD_MINUTES)} minutes, so what was built is kept for the next run, which resumes from it`,
    );
  }
  return Option.getOrElse(outcome, () => TIMED_OUT);
});

/** @hime5 mosaic.character-command.character */
const character = Effect.gen(function* character() {
  const slug = yield* Config.String("ITEM");
  const { cache, persist } = yield* directoriesOf(slug);
  yield* copied(persist, cache);
  const outcome = yield* pipe(
    buildWithinBudget(slug),
    Effect.ensuring(copied(cache, persist).pipe(Effect.orDie)),
  );
  yield* writeOutputs({
    deploy: String(outcome === BUILT),
    resume: String(outcome === TIMED_OUT),
  });
});

export const runCharacter = (): void => {
  runMain("mosaic-character")(character);
};
