import { mustSucceed, outputOf, succeeds } from "@r_masseater/node-repo/process";
import { Array as Arr, Config, Effect, FileSystem, Path, String as Str, pipe } from "effect";

import { CATALOG_FILE, NICO_FILE } from "#/catalog/index.ts";

/** @hime5 nimado-collect.release-state.release */
const RELEASE = "nimado-data";

/** @hime5 nimado-collect.release-state.notes */
const NOTES = "nimado の曲の対応表とニコニコの再生数。YouTube の値は置かない。";

/** @hime5 nimado-collect.release-state.title */
const TITLE = "nimado data";

/** @hime5 nimado-collect.release-state.zstd */
const ZSTD = ".zst";

/** @hime5 nimado-collect.release-state.nico-days */
const NICO_DAYS = "data/days/nico";

/** @hime5 nimado-collect.release-state.nico-days-archive */
const NICO_DAYS_ARCHIVE = "nico-days.tar.zst";

/** @hime5 nimado-collect.release-state.no-assets */
const NO_ASSETS = 0;

/** @hime5 nimado-collect.release-state.compressed */
const COMPRESSED = [CATALOG_FILE, NICO_FILE];

const run = (command: string, args: readonly string[]): ReturnType<typeof mustSucceed> =>
  mustSucceed({ command, args });

/** @hime5 nimado-collect.release-state.repository */
const repository = Config.String("GITHUB_REPOSITORY");

const assetCount = Effect.fn("state.assets")(function* assetCountOf(repo: string) {
  const count = yield* outputOf({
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
      ".assets | length",
    ],
  });
  return Number(Str.trim(count));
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

const decompress = Effect.fn("state.decompress")(function* decompress(state: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const zipped = pipe(
    COMPRESSED,
    Arr.map((name) => path.join(state, `${name}${ZSTD}`)),
  );
  const present = yield* pipe(
    zipped,
    Effect.filter((file) => fileSystem.exists(file)),
  );
  yield* Effect.forEach(present, (file) => run("zstd", ["-d", "-f", "--rm", file]), {
    concurrency: 1,
    discard: true,
  });
  const archive = path.join(state, NICO_DAYS_ARCHIVE);
  const archived = yield* fileSystem.exists(archive);
  if (archived) {
    yield* run("tar", ["--zstd", "-xf", archive, "-C", state]);
    yield* fileSystem.remove(archive);
  }
});

const download = Effect.fn("state.download")(function* download(state: string, repo: string) {
  const assets = yield* assetCount(repo);
  if (assets === NO_ASSETS) {
    return;
  }
  yield* run("gh", ["release", "download", RELEASE, "--repo", repo, "--dir", state, "--clobber"]);
  yield* decompress(state);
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

const compressed = Effect.fn("state.compress")(function* compressed(state: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const present = yield* pipe(
    COMPRESSED,
    Arr.map((name) => path.join(state, name)),
    Effect.filter((file) => fileSystem.exists(file)),
  );
  yield* Effect.forEach(present, (file) => run("zstd", ["-k", "-f", file]), {
    concurrency: 1,
    discard: true,
  });
  return pipe(
    present,
    Arr.map((file) => `${file}${ZSTD}`),
  );
});

const archiveNicoDays = Effect.fn("state.archive")(function* archiveNicoDays(
  state: string,
  upload: string,
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const days = yield* fileSystem.exists(path.join(state, NICO_DAYS));
  if (!days) {
    return [];
  }
  const archive = path.join(upload, NICO_DAYS_ARCHIVE);
  yield* run("tar", ["--zstd", "-cf", archive, "-C", state, NICO_DAYS]);
  return [archive];
});

const uploadState = Effect.fn("state.upload")(function* uploadStateFrom(state: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const repo = yield* repository;
  const upload = yield* fileSystem.makeTempDirectoryScoped();
  const zipped = yield* compressed(state);
  const archived = yield* archiveNicoDays(state, upload);
  const files = [...zipped, ...archived];
  if (!Arr.isReadonlyArrayNonEmpty(files)) {
    return;
  }
  yield* run("gh", ["release", "upload", RELEASE, "--repo", repo, "--clobber", ...files]);
});

/** @internal */
export const saveState = Effect.fn("state.save")(function* saveStateOf(state: string) {
  yield* Effect.scoped(uploadState(state));
});
