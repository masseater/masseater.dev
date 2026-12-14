import { Array as Arr, Option, pipe } from "effect";

import { Accent } from "#/theme.ts";

/** @hime5 med-db.danmaku.comment-colors */
const COMMENT_COLORS = [
  "plain",
  Accent.yellow,
  Accent.pink,
  Accent.cyan,
  "plain",
  Accent.green,
  Accent.orange,
  Accent.purple,
] as const;

/** @stability experimental */
export type CommentTone = (typeof COMMENT_COLORS)[number];

/** @hime5 med-db.danmaku.lane-count */
const LANE_COUNT = 4;

/** @hime5 med-db.danmaku.songs-per-lane */
const SONGS_PER_LANE = 8;

/**
 * @hime5 med-db.danmaku.comment
 * @stability experimental
 */
export type Comment = Readonly<{ key: string; text: string; color: CommentTone }>;

/**
 * @hime5 med-db.danmaku.lane
 * @stability experimental
 */
export type Lane = Readonly<{ key: string; comments: readonly Comment[] }>;

const colorAt = (index: number): CommentTone =>
  Option.getOrElse(Arr.get(COMMENT_COLORS, index % COMMENT_COLORS.length), () =>
    Arr.headNonEmpty(COMMENT_COLORS),
  );

const laneComments = (songTitles: readonly string[], lane: number): readonly Comment[] =>
  pipe(
    songTitles,
    Arr.drop(lane * SONGS_PER_LANE),
    Arr.take(SONGS_PER_LANE),
    Arr.map((text, index) => ({
      key: `${lane.toString()}-${index.toString()}`,
      text,
      color: colorAt(lane + index),
    })),
  );

/** @stability experimental */
export const danmakuLanes = (songTitles: readonly string[]): readonly Lane[] =>
  Arr.makeBy(LANE_COUNT, (lane) => ({
    key: `lane-${lane.toString()}`,
    comments: laneComments(songTitles, lane),
  }));
