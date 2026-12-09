import { Array as Arr, Option, Order, pipe } from "effect";

import {
  PITCH_CLASSES,
  REST,
  STEPS_PER_BEAT,
  SHIFTS,
  chordAgreement,
  chordFit,
  clashOf,
  consonance,
  hostCarriesChords,
  melodyClashOf,
  melodyFit,
  overlapOf,
  sameChordShare,
} from "#/song/index.ts";
import type { Song, StackFit, StackSpan } from "#/song/index.ts";
import { rounded } from "#/tally.ts";

import { apart } from "./apart.ts";
import type { Pairing } from "./subject.ts";
import { WINDOW_BEATS } from "./windows.ts";
import type { Window } from "./windows.ts";

/** @hime5 nembrook.cores.none */
const NONE = 0;

/** @hime5 nembrook.cores.full */
const FULL = 1;

/** @hime5 nembrook.cores.pair */
const PAIR = 2;

/** @hime5 nembrook.cores.threshold */
const THRESHOLD = { vocal: 0.45, sung: 26, overlap: 20, clash: 2 } as const;

/** @hime5 nembrook.cores.weight */
const WEIGHT = { clash: -1.5, same: 2, chords: 1.5, hot: 1.2, overlap: 0.3 } as const;

/** @hime5 nembrook.cores.full-overlap */
const FULL_OVERLAP = 32;

/** @hime5 nembrook.cores.kept */
const KEPT = 4;

/** @hime5 nembrook.cores.near-bars */
const NEAR_BARS = 3;

/** @hime5 nembrook.cores.signature */
const SIGNATURE = { notes: 32, stride: 2 } as const;

/** @hime5 nembrook.cores.rest-mark */
const REST_MARK = ".";

export const ratioDigits = rounded(PAIR);
export const scoreDigits = rounded(NEAR_BARS);

/** @hime5 nembrook.explore-songs.cores.core */
export interface Core {
  readonly hostBar: number;
  readonly guestBar: number;
  readonly shift: number;
  readonly clash: number;
  readonly hostChords: boolean;
  readonly chordAgree: number;
  readonly hot: number;
  readonly hotEach: readonly number[];
  readonly score: number;
}

/** @hime5 nembrook.explore-songs.cores.encounter */
interface Encounter {
  readonly pairing: Pairing;
  readonly hostWindow: Window;
  readonly guestWindow: Window;
}

/** @hime5 nembrook.explore-songs.cores.meeting */
interface Meeting extends Encounter {
  readonly shift: number;
}

const singable = (window: Window): boolean =>
  window.vocal >= THRESHOLD.vocal && window.sung >= THRESHOLD.sung;

const scoreOf = (meeting: Meeting, fit: StackFit): number =>
  WEIGHT.clash * clashOf(fit) +
  WEIGHT.same * sameChordShare(fit) +
  WEIGHT.chords * chordAgreement(fit) +
  consonance(fit) +
  (WEIGHT.hot * (meeting.hostWindow.hot + meeting.guestWindow.hot)) / PAIR +
  WEIGHT.overlap * Math.min(FULL, fit.overlap / FULL_OVERLAP);

const spanOf = ({ pairing, hostWindow, guestWindow, shift }: Meeting): StackSpan => ({
  host: pairing.host.song,
  hostBeat: hostWindow.beat,
  guest: pairing.guest.song,
  guestBeat: guestWindow.beat,
  shift,
  beats: WINDOW_BEATS,
});

const coreOf = (meeting: Meeting): Option.Option<Core> => {
  const { hostWindow, guestWindow, shift } = meeting;
  const span = spanOf(meeting);
  if (melodyClashOf(span) > THRESHOLD.clash) {
    return Option.none();
  }
  const melody = melodyFit(span);
  if (clashOf(melody) > THRESHOLD.clash) {
    return Option.none();
  }
  const fit = { ...melody, ...chordFit(span) };
  return Option.some({
    hostBar: hostWindow.bar,
    guestBar: guestWindow.bar,
    shift,
    clash: clashOf(fit),
    hostChords: hostCarriesChords(fit),
    chordAgree: ratioDigits(chordAgreement(fit)),
    hot: ratioDigits((hostWindow.hot + guestWindow.hot) / PAIR),
    hotEach: [ratioDigits(hostWindow.hot), ratioDigits(guestWindow.hot)],
    score: scoreDigits(scoreOf(meeting, fit)),
  });
};

const overlapping = (encounter: Encounter): boolean =>
  overlapOf(spanOf({ ...encounter, shift: NONE })) >= THRESHOLD.overlap;

const encountersOf = (pairing: Pairing): readonly Encounter[] =>
  pipe(
    pairing.host.windows,
    Arr.filter(singable),
    Arr.flatMap((hostWindow) =>
      pipe(
        pairing.guest.windows,
        Arr.filter(singable),
        Arr.map((guestWindow) => ({ pairing, hostWindow, guestWindow })),
      ),
    ),
    Arr.filter(overlapping),
  );

const meetingsOf = (pairing: Pairing): readonly Meeting[] =>
  pipe(
    encountersOf(pairing),
    Arr.flatMap((encounter) =>
      pipe(
        SHIFTS,
        Arr.map((shift) => ({ ...encounter, shift })),
      ),
    ),
  );

const mark = (pitch: number): string => {
  if (pitch < NONE) {
    return REST_MARK;
  }
  return (pitch % PITCH_CLASSES).toString(PITCH_CLASSES);
};

const signature = (song: Song, bar: number): string =>
  pipe(
    Arr.makeBy(SIGNATURE.notes, (note) =>
      mark(
        song.melody[(song.bars[bar] ?? NONE) * STEPS_PER_BEAT + note * SIGNATURE.stride] ?? REST,
      ),
    ),
    Arr.join(""),
  );

const sameMelodies = (pairing: Pairing, kept: Core, core: Core): boolean =>
  kept.shift === core.shift &&
  signature(pairing.host.song, kept.hostBar) === signature(pairing.host.song, core.hostBar) &&
  signature(pairing.guest.song, kept.guestBar) === signature(pairing.guest.song, core.guestBar);

const near = (kept: Core, core: Core): boolean =>
  Math.abs(kept.hostBar - core.hostBar) < NEAR_BARS &&
  Math.abs(kept.guestBar - core.guestBar) < NEAR_BARS;

export const byScore = <Item extends Readonly<{ score: number }>>(): Order.Order<Item> =>
  Order.flip(Order.mapInput(Order.Number, (item: Item) => item.score));

export const coresOf = (pairing: Pairing): readonly Core[] =>
  pipe(
    meetingsOf(pairing),
    Arr.map(coreOf),
    Arr.getSomes,
    Arr.sortBy(byScore<Core>()),
    apart<Core>({
      limit: KEPT,
      close: (kept, core) => near(kept, core) || sameMelodies(pairing, kept, core),
    }),
  );
