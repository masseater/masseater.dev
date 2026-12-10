import { Array as Arr, Boolean as Bool, Number as Num, Option, pipe } from "effect";

import { BEATS_PER_BAR, STEPS_PER_BAR, STEPS_PER_BEAT, pitchClass } from "#/song/index.ts";
import type { Chord, SongData } from "#/song/index.ts";

import { SILENT, holds, isSilent } from "./chords.ts";
import type { PlanChord } from "./chords.ts";
import type { Placed } from "./lead.ts";
import { songOf } from "./sections.ts";
import type { Section, Songs } from "./sections.ts";
import type { Harmony, Segment } from "./segments.ts";
import { fromMelody } from "./triads.ts";
import { NONE, ONE, TWO } from "./units.ts";

/** @hime5 nembrook.harmony.min-sounding */
const MIN_SOUNDING = 4;

/** @hime5 nembrook.harmony.min-fit */
const MIN_FIT = 0.6;

/** @hime5 nembrook.harmony.half-bar */
const HALF_BAR = 8;

/** @hime5 nembrook.harmony.no-preference */
const NO_PREFERENCE = -1;

/** @hime5 nembrook.harmony.tail-steps */
const TAIL_STEPS = 8;

/** @hime5 nembrook.harmony.halves */
const HALVES = [NONE, ONE] as const;

const shifted = (chord: Chord, shift: number): PlanChord => ({
  name: chord.name,
  root: pitchClass(chord.root + shift),
  bass: pitchClass(chord.bass + shift),
  pcs: pipe(
    chord.tones,
    Arr.map((tone) => pitchClass(tone + shift)),
  ),
});

const songChord = (song: SongData, index: number): Option.Option<Chord> =>
  pipe(Option.fromNullishOr(song.chords[index]), Option.flatten);

const carried = (song: SongData, section: Section, bar: number): readonly PlanChord[] => {
  const first = song.bars[section.srcBar + bar] ?? NONE;
  const out: PlanChord[] = [];
  for (let beat = NONE; beat < BEATS_PER_BAR; beat += ONE) {
    const previous = out[beat - ONE] ?? SILENT;
    out.push(
      Option.match(songChord(song, first + beat), {
        onNone: () => previous,
        onSome: (chord) => shifted(chord, section.shift),
      }),
    );
  }
  return out;
};

const firstSounding = (chords: readonly PlanChord[]): Option.Option<PlanChord> =>
  pipe(
    chords,
    Arr.findFirst((chord) => !isSilent(chord)),
  );

const lengthOf = (notes: readonly Placed[]): number =>
  Num.sumAll(
    pipe(
      notes,
      Arr.map((note) => note.len),
    ),
  );

const fitting = (notes: readonly Placed[], chords: readonly PlanChord[]): number =>
  Num.sumAll(
    pipe(
      notes,
      Arr.map((note) =>
        Bool.match(
          pipe(
            chords,
            Arr.some((chord) => holds(chord, note.pitch)),
          ),
          { onFalse: () => NONE, onTrue: () => note.len },
        ),
      ),
    ),
  );

const needsRewrite = (notes: readonly Placed[], chords: readonly PlanChord[]): boolean => {
  const total = lengthOf(notes);
  return (
    total >= MIN_SOUNDING &&
    (Option.isNone(firstSounding(chords)) || fitting(notes, chords) / total < MIN_FIT)
  );
};

/** @hime5 nembrook.render-medley.harmony.bar-context */
interface BarContext {
  readonly section: Section;
  readonly barStart: number;
  readonly notes: readonly Placed[];
}

const halfChord = (
  window: readonly Placed[],
  first: Option.Option<PlanChord>,
  current: PlanChord,
): PlanChord => {
  if (window.length > NONE) {
    return fromMelody(
      window,
      pipe(
        first,
        Option.map((chord) => chord.root),
        Option.getOrElse(() => NO_PREFERENCE),
      ),
    );
  }
  return pipe(
    first,
    Option.getOrElse(() => current),
  );
};

const rewritten = (context: BarContext, chords: readonly PlanChord[]): readonly PlanChord[] => {
  const first = firstSounding(chords);
  const out = [...chords];
  for (const half of HALVES) {
    const from = context.barStart + half * HALF_BAR;
    const window = pipe(
      context.notes,
      Arr.filter((note) => note.start >= from && note.start < from + HALF_BAR),
    );
    const chord = halfChord(window, first, out[half * TWO] ?? SILENT);
    out[half * TWO] = chord;
    out[half * TWO + ONE] = chord;
  }
  return out;
};

/** @hime5 nembrook.render-medley.harmony.beat */
interface Beat {
  readonly at: number;
  readonly chord: PlanChord;
}

/** @hime5 nembrook.render-medley.harmony.bar-plan */
interface BarPlan {
  readonly beats: readonly Beat[];
  readonly rewrote: boolean;
}

const settle = (chord: PlanChord, first: Option.Option<PlanChord>): PlanChord => {
  if (isSilent(chord)) {
    return pipe(
      first,
      Option.getOrElse(() => SILENT),
    );
  }
  return chord;
};

const barPlan = (context: BarContext, song: SongData, bar: number): BarPlan => {
  const chords = carried(song, context.section, bar);
  const rewrote = needsRewrite(context.notes, chords);
  const checked = Bool.match(rewrote, {
    onFalse: () => chords,
    onTrue: () => rewritten(context, chords),
  });
  const first = firstSounding(chords);
  return {
    rewrote,
    beats: pipe(
      checked,
      Arr.map((chord, beat) => ({
        at: context.barStart + beat * STEPS_PER_BEAT,
        chord: settle(chord, first),
      })),
    ),
  };
};

const sameChord = (left: PlanChord, right: PlanChord): boolean =>
  left === right || (left.name === right.name && left.root === right.root);

const absorbs = (last: Segment, beat: Beat): boolean =>
  last.at + last.len === beat.at && sameChord(last.chord, beat.chord);

const merged = (beats: readonly Beat[]): readonly Segment[] => {
  const out: Segment[] = [];
  for (const beat of beats) {
    const last = pipe(
      Arr.last(out),
      Option.filter((segment) => absorbs(segment, beat)),
    );
    if (Option.isSome(last)) {
      out[out.length - ONE] = { ...last.value, len: last.value.len + STEPS_PER_BEAT };
    } else {
      out.push({ at: beat.at, len: STEPS_PER_BEAT, chord: beat.chord });
    }
  }
  return out;
};

/** @hime5 nembrook.render-medley.harmony.harmony-input */
export interface HarmonyInput {
  readonly sections: readonly Section[];
  readonly songs: Songs;
  readonly melody: readonly Placed[];
  readonly end: number;
}

const sectionPlans = (input: HarmonyInput, section: Section): readonly BarPlan[] => {
  const song = songOf(input.songs, section.song);
  return pipe(
    Arr.range(NONE, section.bars - ONE),
    Arr.map((bar) => {
      const barStart = (section.at + bar) * STEPS_PER_BAR;
      const notes = pipe(
        input.melody,
        Arr.filter(
          (note) =>
            note.section === section.id &&
            note.start >= barStart &&
            note.start < barStart + STEPS_PER_BAR,
        ),
      );
      return barPlan({ section, barStart, notes }, song, bar);
    }),
  );
};

export const harmonyOf = (input: HarmonyInput): Harmony => {
  const plans = pipe(
    input.sections,
    Arr.flatMap((section) => sectionPlans(input, section)),
  );
  const segments = merged(
    pipe(
      plans,
      Arr.flatMap((plan) => plan.beats),
    ),
  );
  const tail = pipe(
    Arr.last(segments),
    Option.map((segment) => segment.chord),
    Option.getOrElse(() => SILENT),
  );
  return {
    segments: [...segments, { at: input.end, len: TAIL_STEPS, chord: tail }],
    end: input.end,
    rewritten: pipe(
      plans,
      Arr.filter((plan) => plan.rewrote),
    ).length,
  };
};
