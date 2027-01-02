import { Array as Arr, Option, String as Str, pipe } from "effect";

/** @hime5 work-metrics.pairs.commit */
export type Commit = Readonly<{ sha: string; subject: string; merge: boolean }>;

/** @hime5 work-metrics.pairs.translation-pair */
export type TranslationPair = Readonly<{ raw: string; fix: string }>;

/** @hime5 work-metrics.pairs.raw */
const RAW = "PLaMo";

/** @hime5 work-metrics.pairs.neighbor-step */
const NEIGHBOR_STEP = 1;

const isFix = (subject: string): boolean =>
  Str.includes("直")(subject) || Str.includes("fix")(Str.toLowerCase(subject));

const isRaw = (commit: Commit): boolean =>
  Str.includes(RAW)(commit.subject) && !isFix(commit.subject);

const pairAt =
  (commits: readonly Commit[]) =>
  (index: number): Option.Option<TranslationPair> =>
    pipe(
      commits,
      Arr.drop(index + NEIGHBOR_STEP),
      Arr.findFirst((commit) => !commit.merge),
      Option.filter((next) => isFix(next.subject)),
      Option.flatMap((next) =>
        Option.map(Arr.get(commits, index), (raw) => ({ raw: raw.sha, fix: next.sha })),
      ),
    );

export const pairsOf = (commits: readonly Commit[]): readonly TranslationPair[] =>
  pipe(
    commits,
    Arr.map((commit, index) => ({ commit, index })),
    Arr.filter(({ commit }) => isRaw(commit)),
    Arr.map(({ index }) => pairAt(commits)(index)),
    Arr.getSomes,
  );
