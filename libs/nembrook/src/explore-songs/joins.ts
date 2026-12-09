import { Array as Arr, Option, pipe } from "effect";

import type { Join } from "#/candidate/index.ts";
import { PITCH_CLASSES, pitchClass, SHIFTS, joinFit, joinValue } from "#/song/index.ts";
import type { JoinFit } from "#/song/index.ts";

import { apart } from "./apart.ts";
import type { Bound, Entry } from "./bounds.ts";
import { byScore, ratioDigits, scoreDigits } from "./cores.ts";
import type { Pairing, Subject } from "./subject.ts";

/** @hime5 nembrook.joins.none */
const NONE = 0;

/** @hime5 nembrook.joins.pair */
const PAIR = 2;

/** @hime5 nembrook.joins.sung */
const SUNG = 0.4;

/** @hime5 nembrook.joins.kept */
const KEPT = 3;

/** @hime5 nembrook.joins.near-bars */
const NEAR_BARS = 4;

/** @hime5 nembrook.joins.leap */
const LEAP = { step: 2, skip: 4 } as const;

/** @hime5 nembrook.joins.smooth */
const SMOOTH = { step: 1, skip: 0.7, leap: 0.4 } as const;

/** @hime5 nembrook.joins.weight */
const WEIGHT = { melody: 0.6, hot: 0.8 } as const;

/** @hime5 nembrook.explore-songs.joins.exit */
interface Exit {
  readonly bound: Bound;
  readonly last: number;
}

/** @hime5 nembrook.explore-songs.joins.entrance */
interface Entrance {
  readonly bound: Bound;
  readonly first: Entry;
}

/** @hime5 nembrook.explore-songs.joins.passage */
interface Passage {
  readonly pairing: Pairing;
  readonly exit: Exit;
  readonly entrance: Entrance;
}

const exitsOf = (subject: Subject): readonly Exit[] =>
  pipe(
    subject.bounds,
    Arr.filter((bound) => bound.out.vocal >= SUNG && bound.out.root >= NONE),
    Arr.map((bound) =>
      pipe(
        bound.last,
        Option.map((last) => ({ bound, last })),
      ),
    ),
    Arr.getSomes,
  );

const entrancesOf = (subject: Subject): readonly Entrance[] =>
  pipe(
    subject.bounds,
    Arr.filter((bound) => bound.into.vocal >= SUNG && bound.into.root >= NONE),
    Arr.map((bound) =>
      pipe(
        bound.first,
        Option.map((first) => ({ bound, first })),
      ),
    ),
    Arr.getSomes,
  );

const leapOf = ({ exit, entrance }: Passage, shift: number): number => {
  const up = pitchClass(entrance.first.pitch + shift - exit.last);
  return Math.min(up, PITCH_CLASSES - up);
};

const smoothness = (leap: number): number => {
  if (leap <= LEAP.step) {
    return SMOOTH.step;
  }
  if (leap <= LEAP.skip) {
    return SMOOTH.skip;
  }
  return SMOOTH.leap;
};

const joinOf = (passage: Passage, fit: JoinFit): Join => {
  const { pairing, exit, entrance } = passage;
  const leap = leapOf(passage, fit.shift);
  const heat = exit.bound.out.hot + entrance.bound.into.hot;
  return {
    from: { key: pairing.host.song.key, bar: exit.bound.bar },
    to: { key: pairing.guest.song.key, bar: entrance.bound.bar },
    shift: fit.shift,
    chordMove: Option.getOrElse(fit.chordMove, () => NONE),
    keyFit: ratioDigits(fit.keyFit),
    leap,
    hot: ratioDigits(heat / PAIR),
    hotEach: [ratioDigits(exit.bound.out.hot), ratioDigits(entrance.bound.into.hot)],
    score: scoreDigits(
      joinValue(fit) + WEIGHT.melody * smoothness(leap) + (WEIGHT.hot * heat) / PAIR,
    ),
  };
};

const shiftedJoins = (passage: Passage): readonly Join[] =>
  pipe(
    SHIFTS,
    Arr.map((shift) =>
      joinFit({ out: passage.exit.bound.out, into: passage.entrance.bound.into, shift }),
    ),
    Arr.map((fit) => joinOf(passage, fit)),
  );

const passagesOf = (pairing: Pairing): readonly Passage[] =>
  pipe(
    exitsOf(pairing.host),
    Arr.flatMap((exit) =>
      pipe(
        entrancesOf(pairing.guest),
        Arr.map((entrance) => ({ pairing, exit, entrance })),
      ),
    ),
  );

const near = (kept: Join, join: Join): boolean =>
  Math.abs(kept.from.bar - join.from.bar) < NEAR_BARS &&
  Math.abs(kept.to.bar - join.to.bar) < NEAR_BARS;

const joinsBetween = (pairing: Pairing): readonly Join[] =>
  pipe(
    passagesOf(pairing),
    Arr.flatMap(shiftedJoins),
    Arr.sortBy(byScore<Join>()),
    apart<Join>({ limit: KEPT, close: near }),
  );

const orderedPairings = (subjects: readonly Subject[]): readonly Pairing[] =>
  pipe(
    subjects,
    Arr.flatMap((host) =>
      pipe(
        subjects,
        Arr.filter((guest) => guest !== host),
        Arr.map((guest) => ({ host, guest })),
      ),
    ),
  );

export const joinsOf = (subjects: readonly Subject[]): readonly Join[] =>
  pipe(orderedPairings(subjects), Arr.flatMap(joinsBetween), Arr.sortBy(byScore<Join>()));
