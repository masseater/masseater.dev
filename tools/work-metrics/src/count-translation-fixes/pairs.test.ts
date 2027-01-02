import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Option, pipe } from "effect";
import { array, constantFrom, integer, record } from "fast-check";

import { pairsOf } from "./pairs.ts";
import type { Commit, TranslationPair } from "./pairs.ts";

/** @hime5 work-metrics.pairs.test.runs */
const RUNS = 100;

/** @hime5 work-metrics.pairs.test.neighbor-step */
const NEIGHBOR_STEP = 1;

/** @hime5 work-metrics.pairs.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.pairs.test.start-position */
const START_POSITION = 0;

/** @hime5 work-metrics.pairs.test.min-commit-id */
const MIN_COMMIT_ID = 0;

/** @hime5 work-metrics.pairs.test.min-commits */
const MIN_COMMITS = 0;

/** @hime5 work-metrics.pairs.test.max-commits */
const MAX_COMMITS = 12;

/** @hime5 work-metrics.pairs.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 work-metrics.pairs.test.authority */
const AUTHORITY = "tools/work-metrics/AGENTS.md and repository#2281";

/** @hime5 work-metrics.pairs.test.commit-kind */
type CommitKind = "raw" | "fix-ja" | "fix-en" | "merge" | "other";

/** @hime5 work-metrics.pairs.test.commit-spec */
type CommitSpec = Readonly<{ kind: CommitKind; id: number }>;

/** @hime5 work-metrics.pairs.test.indexed-spec */
type IndexedSpec = Readonly<{ index: number; spec: CommitSpec }>;

/** @hime5 work-metrics.pairs.test.subjects */
const SUBJECTS: Readonly<Record<CommitKind, string>> = {
  raw: "docs(blog): PLaMo で訳した日本語に置き換える",
  "fix-ja": "docs(blog): PLaMo の訳の誤訳を直す",
  "fix-en": "docs(blog): Fix awkward PLaMo wording",
  merge: "Merge branch 'main' into feature",
  other: "docs(blog): 記事一覧を更新する",
};

const shaFor = (index: number, id: number): string => `sha_${String(index)}_${String(id)}`;

const toCommit = (spec: CommitSpec, index: number): Commit => ({
  sha: shaFor(index, spec.id),
  subject: SUBJECTS[spec.kind],
  merge: spec.kind === "merge",
});

const isFixKind = (kind: CommitKind): boolean => kind === "fix-ja" || kind === "fix-en";

const pairFromAdjacent = (
  current: IndexedSpec,
  next: IndexedSpec,
): Option.Option<TranslationPair> => {
  if (current.spec.kind === "raw" && isFixKind(next.spec.kind)) {
    return Option.some({
      raw: shaFor(current.index, current.spec.id),
      fix: shaFor(next.index, next.spec.id),
    });
  }
  return Option.none();
};

const modelPairs = (specs: readonly CommitSpec[]): readonly TranslationPair[] => {
  const nonMerges = pipe(
    specs,
    Arr.map((spec, index): IndexedSpec => ({ index, spec })),
    Arr.filter((entry) => entry.spec.kind !== "merge"),
  );
  const pairs: TranslationPair[] = [];
  for (let pos = START_POSITION; pos + NEIGHBOR_STEP < nonMerges.length; pos += NEIGHBOR_STEP) {
    const current = Arr.get(nonMerges, pos);
    const next = Arr.get(nonMerges, pos + NEIGHBOR_STEP);
    if (Option.isSome(current) && Option.isSome(next)) {
      const matched = pairFromAdjacent(current.value, next.value);
      if (Option.isSome(matched)) {
        pairs.push(matched.value);
      }
    }
  }
  return pairs;
};

const observedAt = (observations: readonly Observation[], checkpoint: string): unknown => {
  for (const entry of observations) {
    if (entry.checkpoint === checkpoint) {
      return entry.value;
    }
  }
  return { missingCheckpoint: checkpoint };
};

const checkResult = (
  observations: readonly Observation[],
  law: string,
  expected: unknown,
): Verdict => differs("result", law, observedAt(observations, "result"), expected) ?? pass;

/** @hime5 work-metrics.pairs.test.commit-spec-arb */
const commitSpecArb = record({
  kind: constantFrom<CommitKind>("raw", "fix-ja", "fix-en", "merge", "other"),
  id: integer({ min: MIN_COMMIT_ID, max: MAX_COMMITS }),
});

oracleProperty({
  id: "work-metrics.pairs.raw-and-next-fix",
  owns: ["src/count-translation-fixes/pairs.ts#pairsOf"],
  law: {
    statement:
      "pairsOf pairs each non-fix PLaMo translation commit with the immediately following non-merge commit whenever that follower is a Japanese or English fix commit, skipping merge commits and ignoring unpaired or non-fix followers.",
    authority: AUTHORITY,
    limits:
      "Evaluated over generated commit histories containing raw PLaMo commits, Japanese/English fix commits, merge commits, and unrelated commits.",
  },
  histories: {
    arbitrary: array(commitSpecArb, { minLength: MIN_COMMITS, maxLength: MAX_COMMITS }),
    runs: RUNS,
    fixedSeeds: FIXED_SEEDS,
  },
  model: (specs) => modelPairs(specs),
  driver: (specs, observe) => {
    const commits = pipe(specs, Arr.map(toCommit));
    observe("result", pairsOf(commits));
  },
  check: (_specs, observations, expected) =>
    checkResult(observations, "raw PLaMo to next non-merge fix pairing", expected),
});
