import { Array as Arr, pipe } from "effect";

import type { Edge, Join, Placed, Stack } from "#/candidate/index.ts";

import { byScore } from "./cores.ts";
import { spread } from "./spread.ts";
import { WINDOW_BARS } from "./windows.ts";

/** @hime5 nembrook.ranking.triples */
const TRIPLES = 120;

/** @hime5 nembrook.explore-songs.ranking.stacks */
export interface Stacks {
  readonly triples: readonly Stack[];
  readonly pairs: readonly Stack[];
}

const windowOf = ({ key, bar }: Edge | Placed): string =>
  `${key}@${String(Math.round(bar / WINDOW_BARS))}`;

const stackWindows = (stack: Stack): readonly string[] => pipe(stack.songs, Arr.map(windowOf));

const joinWindows = (join: Join): readonly string[] => [windowOf(join.from), windowOf(join.to)];

export const rankedStacks = ({ triples, pairs }: Stacks): readonly Stack[] =>
  pipe(
    [...Arr.take(triples, TRIPLES), ...pairs],
    Arr.sortBy(byScore<Stack>()),
    spread(stackWindows),
  );

export const rankedJoins = (joins: readonly Join[]): readonly Join[] =>
  pipe(joins, spread(joinWindows));
