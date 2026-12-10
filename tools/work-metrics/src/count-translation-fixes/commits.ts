import { listCommits } from "@distilled.cloud/github/pulls";
import { compareCommits, getCommit, getContent } from "@distilled.cloud/github/repos";
import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Schema,
  Stream,
  String as Str,
  pipe,
} from "effect";
import { Base64 } from "effect/encoding";

import { PAGE_SIZE, mergedPulls } from "#/api/index.ts";
import type { Repository } from "#/api/index.ts";
import { fixesOf } from "#/count-translation-fixes/fixes.ts";
import type { FileChange } from "#/count-translation-fixes/fixes.ts";
import { pairsOf } from "#/count-translation-fixes/pairs.ts";
import type { Commit, Pair } from "#/count-translation-fixes/pairs.ts";

/** @hime5 work-metrics.commits.merge-parents */
const MERGE_PARENTS = 2;

/** @hime5 work-metrics.commits.none */
const NONE = 0;

/** @hime5 work-metrics.commits.parallel */
const PARALLEL = 4;

/** @hime5 work-metrics.commits.changed */
type Changed = Readonly<{
  filename: string;
  additions?: number | undefined;
  deletions?: number | undefined;
  patch?: string | undefined;
}>;

/** @hime5 work-metrics.commits.whitespace */
const WHITESPACE = /\s/gu;

/** @hime5 work-metrics.commits.content */
const Content = Schema.Struct({ content: Schema.String });

const linesAt = Effect.fn("translationFixes.lines")(function* linesAt(
  repository: Repository,
  ref: string,
  path: string,
) {
  const found = yield* getContent({ ...repository, path, ref });
  return pipe(
    Schema.decodeUnknownOption(Content)(found),
    Option.map(({ content }) => pipe(content, Str.replaceAll(WHITESPACE, ""))),
    Option.flatMap((encoded) => Option.getSuccess(Base64.decodeString(encoded))),
    Option.match({ onNone: () => NONE, onSome: (text) => Str.split(text, "\n").length }),
  );
});

const changeOf = (file: Changed): FileChange => ({
  filename: file.filename,
  additions: file.additions ?? NONE,
  deletions: file.deletions ?? NONE,
  patch: file.patch ?? "",
});

const commitsOf = Effect.fn("translationFixes.commits")(function* commitsOf(
  repository: Repository,
  number: number,
) {
  const commits = yield* Stream.runCollect(
    listCommits.items({ ...repository, pull_number: number, per_page: PAGE_SIZE }),
  );
  return pipe(
    Arr.fromIterable(commits),
    Arr.map((commit): Commit => ({
      sha: commit.sha,
      subject: Arr.headNonEmpty(Str.split(commit.commit.message, "\n")),
      merge: commit.parents.length >= MERGE_PARENTS,
    })),
  );
});

const pairFixes = Effect.fn("translationFixes.pair")(function* pairFixes(
  repository: Repository,
  pull: Readonly<{ number: number }>,
  pair: Pair,
) {
  const raw = yield* getCommit({ ...repository, ref: pair.raw });
  const fix = yield* compareCommits({ ...repository, basehead: `${pair.raw}...${pair.fix}` });
  const files = pipe(
    raw.files ?? [],
    Arr.map((file) => file.filename),
  );
  const lines = yield* Effect.forEach(files, (path) => linesAt(repository, pair.raw, path), {
    concurrency: 1,
  });
  return fixesOf({ repository: `${repository.owner}/${repository.repo}`, number: pull.number })({
    files,
    translatedLines: Num.sumAll(lines),
    fix: pipe(fix.files ?? [], Arr.map(changeOf)),
  });
});

const pullFixes = Effect.fn("translationFixes.pull")(function* pullFixes(
  repository: Repository,
  pull: Readonly<{ number: number }>,
) {
  const commits = yield* commitsOf(repository, pull.number);
  return yield* Effect.forEach(pairsOf(commits), (pair) => pairFixes(repository, pull, pair), {
    concurrency: 1,
  });
});

const fixesSince = Effect.fn("translationFixes.since")(function* fixesSince(
  repository: Repository,
  since: number,
) {
  const pulls = yield* mergedPulls(repository, since);
  const found = yield* Effect.forEach(pulls, (pull) => pullFixes(repository, pull), {
    concurrency: PARALLEL,
  });
  return Arr.flatten(found);
});

/** @internal */
export const translationFixes = fixesSince;
