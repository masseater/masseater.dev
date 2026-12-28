import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { layer } from "@effect/vitest";
import { run } from "@r_masseater/node-repo/process";
import { Effect, FileSystem, Path, String as Str } from "effect";
import { expect } from "vite-plus/test";

import { prepared } from "./watch.ts";

/** @hime5 upstream-check.watch.test.commit */
const COMMIT = [
  "-c",
  "user.name=test",
  "-c",
  "user.email=test@example.com",
  "commit",
  "--quiet",
  "--allow-empty",
  "--message",
];

/** @hime5 upstream-check.watch.test.shallow-clone */
const shallowClone = Effect.gen(function* shallowClone() {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const parent = yield* fileSystem.makeTempDirectoryScoped();
  const origin = path.join(parent, "origin");
  const directory = path.join(parent, "checkout");
  yield* run("git", ["init", "--quiet", "--template=", origin]);
  yield* run("git", [...COMMIT, "first"], { cwd: origin });
  yield* run("git", [...COMMIT, "second"], { cwd: origin });
  yield* run("git", [
    "clone",
    "--quiet",
    "--template=",
    "--depth",
    "1",
    `file://${origin}`,
    directory,
  ]);
  return directory;
});

layer(nodeServices)((it) => {
  it.effect("prepares a repository that has no package.json with its whole history", () =>
    Effect.gen(function* preparesWithoutManifest() {
      const directory = yield* shallowClone;
      const ready = yield* prepared({ repository: "without-manifest", directory });
      const commits = yield* run("git", ["rev-list", "--count", "HEAD"], { cwd: directory });

      expect(ready).toBe(directory);
      expect(Str.trim(commits)).toBe("2");
    }).pipe(Effect.scoped),
  );
});
