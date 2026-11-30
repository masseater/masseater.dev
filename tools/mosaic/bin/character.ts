#!/usr/bin/env node
import {
  mustSucceed,
  succeeds,
  warn,
  writeOutputs,
} from "@r_masseater/masseater-utils/github-workflow";
import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Config, Duration, Effect, FileSystem, Option, Path, pipe } from "effect";

const CACHE = "tools/mosaic/.cache";
const PERSIST = "tools/mosaic/.persist";
const MOSAIC = "target/release/mosaic";

const inRepository = Effect.fn("inRepository")(function* inRepository(file: string) {
  const path = yield* Path.Path;
  return path.resolve(import.meta.dirname, "..", "..", "..", file);
});

const STAGGER_SLOTS = 6;
const STAGGER_SECONDS = 30;
const SONGS_MINUTES = 180;
const BUILD_MINUTES = 300;
const POOLED = [
  "small",
  "target.png",
  "vocadb/songs.json",
  "vocadb/progress.json",
  "thumbs.json",
  "niconico-og.json",
];
const STEPS = ["pool", "solve", "site"];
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

const fetchSongs = Effect.fn("fetchSongs")(function* fetchSongs(mosaic: string, slug: string) {
  const fetched = yield* succeeds({ command: mosaic, args: ["songs", slug] }).pipe(
    Effect.timeoutOption(Duration.minutes(SONGS_MINUTES)),
    Effect.map(Option.getOrElse(() => false)),
  );
  if (!fetched) {
    yield* warn(
      `The songs of ${slug} were not all fetched, so the pool waits for the next run, which resumes from what was fetched`,
    );
  }
  return fetched;
});

const build = Effect.fn("build")(function* build(slug: string) {
  const mosaic = yield* inRepository(MOSAIC);
  const jobIndex = yield* Config.Int("JOB_INDEX").pipe(Config.withDefault(FIRST_JOB));
  yield* Effect.sleep(Duration.seconds((jobIndex % STAGGER_SLOTS) * STAGGER_SECONDS));
  const fetched = yield* fetchSongs(mosaic, slug);
  if (fetched) {
    yield* Effect.forEach(STEPS, (step) => mustSucceed({ command: mosaic, args: [step, slug] }), {
      concurrency: 1,
      discard: true,
    });
  }
  return fetched;
});

const buildWithinBudget = Effect.fn("buildWithinBudget")(function* buildWithinBudget(slug: string) {
  const built = yield* build(slug).pipe(Effect.timeoutOption(Duration.minutes(BUILD_MINUTES)));
  if (Option.isNone(built)) {
    yield* warn(
      `The build of ${slug} did not finish in ${String(BUILD_MINUTES)} minutes, so what was built is kept for the next run, which resumes from it`,
    );
  }
  return Option.getOrElse(built, () => false);
});

const character = Effect.gen(function* character() {
  const slug = yield* Config.String("ITEM");
  const { cache, persist } = yield* directoriesOf(slug);
  yield* copied(persist, cache);
  const built = yield* pipe(
    buildWithinBudget(slug),
    Effect.ensuring(copied(cache, persist).pipe(Effect.orDie)),
  );
  yield* writeOutputs({ deploy: String(built) });
});

runMain("mosaic-character")(character);
