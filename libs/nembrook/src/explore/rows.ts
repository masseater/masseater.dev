import { Array as Arr, Option, pipe } from "effect";

import { joinId, stackId } from "#/candidate/index.ts";
import type { Join, Stack } from "#/candidate/index.ts";
import type { Songbook } from "#/explore-songs/index.ts";
import type { Idea, JoinIdea, StackIdea } from "#/project/index.ts";

import { Pick } from "./messages.ts";
import type { AnyPick, ExploreModel } from "./messages.ts";

/** @hime5 nembrook.rows.hot */
const HOT = 0.6;

/** @hime5 nembrook.rows.all */
const ALL = "";

export type StackLike = Pick<Stack, "bars" | "chordAgree" | "chords" | "clash" | "songs">;

/** @hime5 nembrook.explore.rows.join-like */
export type JoinLike = Pick<Join, "from" | "keyFit" | "shift" | "to"> &
  Readonly<{ chordMove: number | null }>;

/** @hime5 nembrook.explore.rows.row */
export interface Row {
  readonly pick: AnyPick;
  readonly source: string;
  readonly mine: Option.Option<string>;
}

/** @hime5 nembrook.explore.rows.stack-row */
export interface StackRow extends Row {
  readonly stack: StackLike;
}

/** @hime5 nembrook.explore.rows.join-row */
export interface JoinRow extends Row {
  readonly join: JoinLike;
}

export type Filter = Pick<ExploreModel, "hotOnly" | "limit" | "song">;

const hotEnough = (filter: Filter, hotEach: readonly number[]): boolean =>
  !filter.hotOnly ||
  pipe(
    hotEach,
    Arr.every((heat) => heat >= HOT),
  );

const about = (filter: Filter, keys: readonly string[]): boolean =>
  filter.song === ALL || keys.includes(filter.song);

const stackRow = (stack: StackLike, mine: Option.Option<string>): StackRow => {
  const source = stackId(stack);
  const play = Option.match(mine, { onNone: () => source, onSome: (id) => `i:${id}` });
  const { songs, bars, chords } = stack;
  return { stack, source, mine, pick: Pick.Stack({ play, songs, bars, chords }) };
};

const joinRow = (join: JoinLike, mine: Option.Option<string>): JoinRow => {
  const source = joinId(join);
  const play = Option.match(mine, { onNone: () => source, onSome: (id) => `i:${id}` });
  const { from, to, shift } = join;
  return { join, source, mine, pick: Pick.Join({ play, from, to, shift }) };
};

const isStackIdea = (idea: Idea): idea is StackIdea => idea.kind === "stack";

const isJoinIdea = (idea: Idea): idea is JoinIdea => idea.kind === "join";

export const matchingStacks = ({
  songbook,
  filter,
}: Readonly<{ songbook: Songbook; filter: Filter }>): readonly Stack[] =>
  pipe(
    songbook.stacks,
    Arr.filter((stack) => {
      const keys = pipe(
        stack.songs,
        Arr.map((placed) => placed.key),
      );
      return hotEnough(filter, stack.hotEach) && about(filter, keys);
    }),
  );

export const matchingJoins = ({
  songbook,
  filter,
}: Readonly<{ songbook: Songbook; filter: Filter }>): readonly Join[] =>
  pipe(
    songbook.joins,
    Arr.filter(
      (join) => hotEnough(filter, join.hotEach) && about(filter, [join.from.key, join.to.key]),
    ),
  );

export const stackRows = ({
  found,
  ideas,
  limit,
}: Readonly<{
  found: readonly Stack[];
  ideas: readonly Idea[];
  limit: number;
}>): readonly StackRow[] => {
  const mine = pipe(
    ideas,
    Arr.filter(isStackIdea),
    Arr.map((idea) => stackRow(idea, Option.some(idea.id))),
  );
  const listed = pipe(
    found,
    Arr.take(limit),
    Arr.map((stack) => stackRow(stack, Option.none())),
  );
  return [...mine, ...listed];
};

export const joinRows = ({
  found,
  ideas,
  limit,
}: Readonly<{
  found: readonly Join[];
  ideas: readonly Idea[];
  limit: number;
}>): readonly JoinRow[] => {
  const mine = pipe(
    ideas,
    Arr.filter(isJoinIdea),
    Arr.map((idea) => joinRow(idea, Option.some(idea.id))),
  );
  const listed = pipe(
    found,
    Arr.take(limit),
    Arr.map((join) => joinRow(join, Option.none())),
  );
  return [...mine, ...listed];
};
