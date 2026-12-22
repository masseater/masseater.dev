import { layer as nodeFileSystem } from "@effect/platform-node-shared/NodeFileSystem";
import { layer as nodePath } from "@effect/platform-node-shared/NodePath";
import { layer } from "@effect/vitest";
import { Cause, Effect, FileSystem, Layer, Path, Record as Rec } from "effect";
import { simpleGit } from "simple-git";
import type { SimpleGit } from "simple-git";
import { expect } from "vite-plus/test";

import { entryDatesIn } from "./remark-git-date.ts";

/** @hime5 entry-markdown.remark-git-date.test.article */
const ARTICLE = "article.md";

/** @hime5 entry-markdown.remark-git-date.test.first-commit */
const FIRST_COMMIT = "2026-01-02";

/** @hime5 entry-markdown.remark-git-date.test.last-commit */
const LAST_COMMIT = "2026-05-06";

const committerOn = (date: string): Readonly<Record<string, string>> => ({
  GIT_AUTHOR_NAME: "test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "test",
  GIT_COMMITTER_EMAIL: "test@example.com",
  GIT_COMMITTER_DATE: `${date}T00:00:00Z`,
});

const git = (baseDir: string): SimpleGit =>
  simpleGit({ baseDir, allowEnvironment: Rec.keys(committerOn("")) });

const written = Effect.fn(function* written(directory: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* Effect.promise(() => git(directory).init());
  yield* Effect.forEach(
    [FIRST_COMMIT, "2026-03-04", LAST_COMMIT],
    Effect.fn(function* committed(date) {
      yield* fileSystem.writeFileString(path.join(directory, ARTICLE), date);
      yield* Effect.promise(() => git(directory).add(ARTICLE));
      yield* Effect.promise(() => git(directory).env(committerOn(date)).commit(date));
    }),
    { concurrency: 1 },
  );
});

layer(Layer.mergeAll(nodeFileSystem, nodePath))("entryDatesIn", (it) => {
  it.effect("gives the dates of the first and the last commit of an article", () =>
    Effect.gen(function* dated() {
      const fileSystem = yield* FileSystem.FileSystem;
      const directory = yield* fileSystem.makeTempDirectoryScoped();
      yield* written(directory);

      const dates = yield* entryDatesIn(git(directory), ARTICLE);

      expect(dates).toStrictEqual({ date: FIRST_COMMIT, updated: LAST_COMMIT });
    }),
  );

  it.effect("stops in a shallow clone, whose commits hold wrong dates", () =>
    Effect.gen(function* shallow() {
      const fileSystem = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const directory = yield* fileSystem.makeTempDirectoryScoped();
      const origin = path.join(directory, "origin");
      const clone = path.join(directory, "clone");
      yield* fileSystem.makeDirectory(origin);
      yield* written(origin);
      yield* Effect.promise(() => simpleGit().clone(`file://${origin}`, clone, ["--depth", "1"]));

      const cause = yield* entryDatesIn(git(clone), ARTICLE).pipe(Effect.sandbox, Effect.flip);

      expect(Cause.pretty(cause)).toContain("git fetch --unshallow");
    }),
  );
});
