import { expect, it } from "@effect/vitest";
import { HashSet, Option } from "effect";

import { neighborsOf } from "./neighbors.ts";
import type { SiblingPart } from "./neighbors.ts";

/** @hime5 med-db.neighbors.test.self */
const SELF = 1;

/** @hime5 med-db.neighbors.test.song */
const SONG = { alpha: 2, bravo: 3, charlie: 4, delta: 5, echo: 6, foxtrot: 7, golf: 8 };

/** @hime5 med-db.neighbors.test.video */
const VIDEO = { one: 10, two: 11, three: 12, layered: 20, repeat: 30 };

/** @hime5 med-db.neighbors.test.at */
const AT = { first: 1, second: 2, third: 3, fourth: 4 };

/** @hime5 med-db.neighbors.test.span */
const SPAN = {
  long: { start: 10, end: 40 },
  over: { start: 30, end: 60 },
  touching: { start: 40, end: 70 },
  later: { start: 100, end: 110 },
};

/** @hime5 med-db.neighbors.test.twice */
const TWICE = 2;

/** @hime5 med-db.neighbors.test.once */
const ONCE = 1;

/** @hime5 med-db.song.neighbors.test.span */
type Span = Readonly<{ start: number; end: number }>;

const part = (videoId: number, position: number, songId: number): SiblingPart => ({
  videoId,
  position,
  songId,
  title: `曲${songId.toString()}`,
  startSec: Option.none(),
  endSec: Option.none(),
});

const timed = (found: SiblingPart, span: Span): SiblingPart => ({
  ...found,
  startSec: Option.some(span.start),
  endSec: Option.some(span.end),
});

it("曲順のわかるメドレーだけで直前と直後を数える", () => {
  const found = neighborsOf(SELF, HashSet.make(VIDEO.one, VIDEO.two), [
    part(VIDEO.one, AT.first, SONG.alpha),
    part(VIDEO.one, AT.second, SELF),
    part(VIDEO.one, AT.third, SONG.bravo),
    part(VIDEO.two, AT.first, SONG.alpha),
    part(VIDEO.two, AT.second, SELF),
    part(VIDEO.two, AT.third, SONG.charlie),
    part(VIDEO.three, AT.first, SONG.delta),
    part(VIDEO.three, AT.second, SELF),
    part(VIDEO.three, AT.third, SONG.echo),
  ]);

  expect(found.orderedVideos).toBe(TWICE);
  expect(found.before).toStrictEqual([{ id: SONG.alpha, title: "曲2", count: TWICE }]);
  expect(found.after).toStrictEqual([
    { id: SONG.bravo, title: "曲3", count: ONCE },
    { id: SONG.charlie, title: "曲4", count: ONCE },
  ]);
});

it("時間が重なる別の曲を重ねとして数え、曲順のわからないメドレーでも数える", () => {
  const found = neighborsOf(SELF, HashSet.empty(), [
    timed(part(VIDEO.layered, AT.first, SELF), SPAN.long),
    timed(part(VIDEO.layered, AT.second, SONG.foxtrot), SPAN.over),
    timed(part(VIDEO.layered, AT.third, SONG.golf), SPAN.touching),
    timed(part(VIDEO.layered, AT.fourth, SELF), SPAN.later),
  ]);

  expect(found.layered).toStrictEqual([{ id: SONG.foxtrot, title: "曲7", count: ONCE }]);
  expect(found.before).toStrictEqual([]);
  expect(found.after).toStrictEqual([]);
});

it("同じ曲が続いても自分自身は数えない", () => {
  const found = neighborsOf(SELF, HashSet.make(VIDEO.repeat), [
    part(VIDEO.repeat, AT.first, SELF),
    part(VIDEO.repeat, AT.second, SELF),
  ]);

  expect(found.before).toStrictEqual([]);
  expect(found.after).toStrictEqual([]);
});
