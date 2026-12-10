import { Array as Arr, Order, pipe } from "effect";

import type { Stack } from "#/candidate/index.ts";
import { splitShift } from "#/song/index.ts";

import { byScore, coresOf } from "./cores.ts";
import type { Core } from "./cores.ts";
import { grown } from "./grow.ts";
import type { Seed } from "./grow.ts";
import type { Pairing, Subject } from "./subject.ts";

/** @hime5 nembrook.stacks.one */
const ONE = 1;

/** @hime5 nembrook.explore-songs.stacks.found */
export interface Found {
  readonly stack: Stack;
  readonly hostCore: number;
  readonly guestCore: number;
}

const chordsKey = ({ host, guest }: Pairing, core: Core): string => {
  if (core.hostChords) {
    return host.song.key;
  }
  return guest.song.key;
};

const foundOf = ({ pairing, core }: Seed): Found => {
  const span = grown({ pairing, core });
  const [hostShift, guestShift] = splitShift(core.shift);
  return {
    hostCore: core.hostBar,
    guestCore: core.guestBar,
    stack: {
      songs: [
        { key: pairing.host.song.key, bar: span.hostBar, shift: hostShift },
        { key: pairing.guest.song.key, bar: span.guestBar, shift: guestShift },
      ],
      bars: span.bars,
      clash: core.clash,
      chordAgree: core.chordAgree,
      chords: chordsKey(pairing, core),
      hot: core.hot,
      hotEach: core.hotEach,
      score: core.score,
    },
  };
};

const pairingsOf = (subjects: readonly Subject[]): readonly Pairing[] =>
  pipe(
    subjects,
    Arr.flatMap((host, index) =>
      pipe(
        subjects,
        Arr.drop(index + ONE),
        Arr.map((guest) => ({ host, guest })),
      ),
    ),
  );

const foundIn = (pairing: Pairing): readonly Found[] =>
  pipe(
    coresOf(pairing),
    Arr.map((core) => foundOf({ pairing, core })),
  );

const byStackScore = Order.mapInput(byScore<Stack>(), (found: Found) => found.stack);

export const stacksOf = (subjects: readonly Subject[]): readonly Found[] =>
  pipe(pairingsOf(subjects), Arr.flatMap(foundIn), Arr.sortBy(byStackScore));
