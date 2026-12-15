import { createZstdCompress, createZstdDecompress } from "node:zlib";

import { pipeThroughSimple } from "@effect/platform-node/NodeStream";
import { mustSucceed, outputOf, succeeds } from "@r_masseater/node-repo/process";
import {
  Array as Arr,
  Config,
  Effect,
  FileSystem,
  Path,
  Stream,
  String as Str,
  pipe,
} from "effect";

import { CATALOG_FILE, NICO_FILE } from "#/catalog/index.ts";

/** @hime5 nimado-collect.release-state.release */
const RELEASE = "nimado-data";

/** @hime5 nimado-collect.release-state.notes */
const NOTES = "nimado の曲の対応表とニコニコの再生数。YouTube の値は置かない。";

/** @hime5 nimado-collect.release-state.title */
const TITLE = "nimado data";

/** @hime5 nimado-collect.release-state.zstd */
const ZSTD = ".zst";

/** @hime5 nimado-collect.release-state.compressed */
const COMPRESSED = [CATALOG_FILE, NICO_FILE];

const run = (command: string, args: readonly string[]): ReturnType<typeof mustSucceed> =>
  mustSucceed({ command, args });

/** @hime5 nimado-collect.release-state.repository */
const repository = Config.String("GITHUB_REPOSITORY");

const assetNames = Effect.fn("state.asset-names")(function* assetNamesOf(repo: string) {
  const names = yield* outputOf({
    command: "gh",
    args: [
      "release",
      "view",
      RELEASE,
      "--repo",
      repo,
      "--json",
      "assets",
      "--jq",
      ".assets[].name",
    ],
  });
  return pipe(names, Str.split("\n"), Arr.map(Str.trim), Arr.filter(Str.isNonEmpty));
});

const createRelease = (repo: string): ReturnType<typeof run> =>
  run("gh", [
    "release",
    "create",
    RELEASE,
    "--repo",
    repo,
    "--prerelease",
    "--title",
    TITLE,
    "--notes",
    NOTES,
  ]);

const unzstdFile = Effect.fn("state.unzstd")(function* unzstdFile(state: string, name: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const packed = path.join(state, `${name}${ZSTD}`);
  if (!(yield* fileSystem.exists(packed))) {
    return;
  }
  const sink = fileSystem.sink(path.join(state, name));
  yield* fileSystem.stream(packed).pipe(
    pipeThroughSimple(() => createZstdDecompress()),
    Stream.orDie,
    Stream.run(sink),
  );
  yield* fileSystem.remove(packed);
});

const patternsOf = (names: readonly string[]): readonly string[] =>
  pipe(
    names,
    Arr.flatMap((name) => ["--pattern", name]),
  );

const download = Effect.fn("state.download")(function* download(state: string, repo: string) {
  const assets = yield* assetNames(repo);
  const packed = pipe(
    COMPRESSED,
    Arr.map((name) => `${name}${ZSTD}`),
    Arr.filter((name) => Arr.contains(assets, name)),
  );
  if (!Arr.isReadonlyArrayNonEmpty(packed)) {
    return;
  }
  yield* run("gh", [
    "release",
    "download",
    RELEASE,
    "--repo",
    repo,
    "--dir",
    state,
    "--clobber",
    ...patternsOf(packed),
  ]);
  yield* Effect.forEach(COMPRESSED, (name) => unzstdFile(state, name), {
    concurrency: 1,
    discard: true,
  });
});

/** @internal */
export const restoreState = Effect.fn("state.restore")(function* restoreStateInto(state: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const repo = yield* repository;
  yield* fileSystem.makeDirectory(state, { recursive: true });
  const viewed = yield* succeeds({
    command: "gh",
    args: ["release", "view", RELEASE, "--repo", repo],
  });
  if (!viewed) {
    yield* createRelease(repo);
    return;
  }
  yield* download(state, repo);
});

const zstdFile = Effect.fn("state.zstd")(function* zstdFile(file: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const packed = `${file}${ZSTD}`;
  yield* fileSystem.stream(file).pipe(
    pipeThroughSimple(() => createZstdCompress()),
    Stream.orDie,
    Stream.run(fileSystem.sink(packed)),
  );
  return packed;
});

const removeOthers = Effect.fn("state.remove-others")(function* removeOthers(
  repo: string,
  kept: readonly string[],
) {
  const names = yield* assetNames(repo);
  const others = pipe(
    names,
    Arr.filter((name) => !Arr.contains(kept, name)),
  );
  yield* Effect.forEach(
    others,
    (name) => run("gh", ["release", "delete-asset", RELEASE, name, "--repo", repo, "--yes"]),
    { concurrency: 1, discard: true },
  );
});

const uploadState = Effect.fn("state.upload")(function* uploadStateFrom(state: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const repo = yield* repository;
  const present = yield* pipe(
    COMPRESSED,
    Arr.map((name) => path.join(state, name)),
    Effect.filter((file) => fileSystem.exists(file)),
  );
  const files = yield* Effect.forEach(present, zstdFile, { concurrency: 1 });
  if (!Arr.isReadonlyArrayNonEmpty(files)) {
    return;
  }
  yield* run("gh", ["release", "upload", RELEASE, "--repo", repo, "--clobber", ...files]);
  yield* removeOthers(
    repo,
    pipe(
      files,
      Arr.map((file) => path.basename(file)),
    ),
  );
});

/** @internal */
export const saveState = Effect.fn("state.save")(function* saveStateOf(state: string) {
  yield* uploadState(state);
});
