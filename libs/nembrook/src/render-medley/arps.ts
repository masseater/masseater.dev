import { Array as Arr, Boolean as Bool, Option, pipe } from "effect";

import { STEPS_PER_BAR, STEPS_PER_BEAT } from "#/song/index.ts";

import { pool } from "./chords.ts";
import type { PlanChord } from "./chords.ts";
import type { Track, Voiced } from "./score.ts";
import { TRACK } from "./score.ts";
import { segmentAt, silentAt } from "./segments.ts";
import type { Harmony, Segment } from "./segments.ts";
import { NONE, ONE, THREE, TWO } from "./units.ts";

/** @hime5 nembrook.arps.arp-low */
const ARP_LOW = 57;

/** @hime5 nembrook.arps.arp-high */
const ARP_HIGH = 81;

/** @hime5 nembrook.arps.second-low */
const SECOND_LOW = 72;

/** @hime5 nembrook.arps.second-high */
const SECOND_HIGH = 96;

/** @hime5 nembrook.arps.arp-len */
const ARP_LEN = 0.8;

/** @hime5 nembrook.arps.second-len */
const SECOND_LEN = 0.7;

/** @hime5 nembrook.arps.burst-len */
const BURST_LEN = 0.42;

/** @hime5 nembrook.arps.accent-arp */
const ACCENT_ARP = 96;

/** @hime5 nembrook.arps.soft-arp */
const SOFT_ARP = 76;

/** @hime5 nembrook.arps.accent-second */
const ACCENT_SECOND = 92;

/** @hime5 nembrook.arps.soft-second */
const SOFT_SECOND = 70;

/** @hime5 nembrook.arps.burst-from */
const BURST_FROM = 12;

/** @hime5 nembrook.arps.burst-base */
const BURST_BASE = 70;

/** @hime5 nembrook.arps.burst-step */
const BURST_STEP = 4;

/** @hime5 nembrook.arps.skip-order */
const SKIP_ORDER = [NONE, TWO, ONE, THREE] as const;

/** @hime5 nembrook.arps.skip-cycle */
const SKIP_CYCLE = 4;

/** @hime5 nembrook.render-medley.arps.colour */
interface Colour {
  readonly accent: number;
  readonly soft: number;
}

/** @hime5 nembrook.render-medley.arps.hit */
interface Hit {
  readonly pitch: number;
  readonly start: number;
  readonly len: number;
  readonly vel: number;
}

const note = (track: Track, hit: Hit): Voiced => ({ track, ...hit });

const picked = (pitches: readonly number[], index: number): Option.Option<number> =>
  pipe(pitches, Arr.get(index));

const weighted = (step: number, colour: Colour): number =>
  Bool.match(step % STEPS_PER_BEAT === NONE, {
    onFalse: () => colour.soft,
    onTrue: () => colour.accent,
  });

const pingPong = (length: number, index: number): number => {
  const cycle = TWO * length - TWO;
  const folded = Bool.match(length > ONE, {
    onFalse: () => NONE,
    onTrue: () => index % cycle,
  });
  return Bool.match(folded < length, {
    onFalse: () => cycle - folded,
    onTrue: () => folded,
  });
};

const arpNote = (chord: PlanChord, step: number, since: number): readonly Voiced[] => {
  const pitches = pool(chord, ARP_LOW, ARP_HIGH);
  return pipe(
    picked(pitches, pingPong(pitches.length, since)),
    Option.map((pitch) =>
      note(TRACK.arp, {
        pitch,
        start: step,
        len: ARP_LEN,
        vel: weighted(step, { accent: ACCENT_ARP, soft: SOFT_ARP }),
      }),
    ),
    Option.toArray,
  );
};

/** @hime5 nembrook.render-medley.arps.arp-context */
export interface ArpContext {
  readonly harmony: Harmony;
  readonly hot: ReadonlySet<number>;
}

const bursting = (context: ArpContext, step: number): boolean => {
  const bar = Math.floor(step / STEPS_PER_BAR);
  return bar % TWO === ONE && step % STEPS_PER_BAR >= BURST_FROM && !context.hot.has(bar);
};

const burstNotes = (chord: PlanChord, step: number): readonly Voiced[] => {
  const pitches = pool(chord, SECOND_LOW, SECOND_HIGH);
  return pipe(
    [NONE, ONE],
    Arr.flatMap((half) => {
      const index = ((step % STEPS_PER_BAR) - BURST_FROM) * TWO + half;
      return pipe(
        picked(pitches, Math.max(NONE, pitches.length - ONE - (index % pitches.length))),
        Option.map((pitch) =>
          note(TRACK.arp2, {
            pitch,
            start: step + half / TWO,
            len: BURST_LEN,
            vel: BURST_BASE + index * BURST_STEP,
          }),
        ),
        Option.toArray,
      );
    }),
  );
};

const skipOf = (index: number): number =>
  (SKIP_ORDER[index % SKIP_CYCLE] ?? NONE) + Math.floor(index / SKIP_CYCLE);

const plainSecond = (chord: PlanChord, step: number, played: number): readonly Voiced[] => {
  const pitches = pool(chord, SECOND_LOW, SECOND_HIGH);
  return pipe(
    picked(pitches, skipOf(played) % pitches.length),
    Option.map((pitch) =>
      note(TRACK.arp2, {
        pitch,
        start: step,
        len: SECOND_LEN,
        vel: weighted(step, { accent: ACCENT_SECOND, soft: SOFT_SECOND }),
      }),
    ),
    Option.toArray,
  );
};

const playedBefore = (context: ArpContext, segment: Segment, step: number): number =>
  pipe(
    Arr.range(segment.at, step - ONE),
    Arr.filter((earlier) => earlier < step && !bursting(context, earlier)),
  ).length;

const stepNotes = (context: ArpContext, step: number): readonly Voiced[] => {
  if (silentAt(context.harmony, step)) {
    return [];
  }
  const segment = segmentAt(context.harmony, step);
  const arp = arpNote(segment.chord, step, step - segment.at);
  if (bursting(context, step)) {
    return [...arp, ...burstNotes(segment.chord, step)];
  }
  return [...arp, ...plainSecond(segment.chord, step, playedBefore(context, segment, step))];
};

export const arpsOf = (context: ArpContext, end: number): readonly Voiced[] =>
  pipe(
    Arr.range(NONE, end - ONE),
    Arr.flatMap((step) => stepNotes(context, step)),
  );
