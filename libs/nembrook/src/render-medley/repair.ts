import { Array as Arr, Option, Order, Record as Rec, pipe } from "effect";

import { pitchClass } from "#/song/index.ts";

import type { PlanChord } from "./chords.ts";
import { scoreOf, voicedOf } from "./score.ts";
import type { PlannedNote, Score, Track } from "./score.ts";
import { chordAt } from "./segments.ts";
import type { Harmony } from "./segments.ts";
import { ACCOMPANIMENT, clashesWith, melodyIndex, over, toneIn } from "./sounding.ts";
import type { Index, Sounding } from "./sounding.ts";
import { NONE, ONE, PRECISION } from "./units.ts";

/** @hime5 nembrook.repair.reach */
const REACH = 7;

/** @hime5 nembrook.repair.key-span */
const KEY_SPAN = 128;

/** @hime5 nembrook.render-medley.repair.repaired */
export interface Repaired {
  readonly moved: number;
  readonly dropped: number;
  readonly total: number;
}

/** @hime5 nembrook.render-medley.repair.consonant */
export interface Consonant {
  readonly score: Score;
  readonly repaired: Readonly<Record<string, Repaired>>;
}

/** @hime5 nembrook.render-medley.repair.pass */
interface Pass {
  readonly kept: readonly PlannedNote[];
  readonly taken: ReadonlySet<number>;
  readonly moved: number;
  readonly dropped: number;
}

/** @hime5 nembrook.render-medley.repair.setting */
interface Setting {
  readonly index: Index;
  readonly harmony: Harmony;
}

/** @hime5 nembrook.render-medley.repair.need */
interface Need {
  readonly note: PlannedNote;
  readonly chord: PlanChord;
  readonly against: readonly Sounding[];
  readonly taken: ReadonlySet<number>;
}

const keyOf = (start: number, pitch: number): number =>
  Math.round(start * PRECISION) * KEY_SPAN + pitch;

const candidatesFor = ({ note, chord, against, taken }: Need): readonly number[] => {
  const allowed = new Set([
    ...chord.pcs,
    ...pipe(
      against,
      Arr.map((other) => pitchClass(other.pitch)),
    ),
  ]);
  const byCloseness = Order.combine(
    Order.mapInput(Order.Number, (pitch: number) => Math.abs(pitch - note.pitch)),
    Order.combine(
      Order.mapInput(Order.Number, (pitch: number) => Number(!toneIn(chord.pcs, pitch))),
      Order.Number,
    ),
  );
  return pipe(
    Arr.range(note.pitch - REACH, note.pitch + REACH),
    Arr.filter(
      (pitch) =>
        pitch !== note.pitch &&
        allowed.has(pitchClass(pitch)) &&
        !clashesWith(pitch, against) &&
        !taken.has(keyOf(note.start, pitch)),
    ),
    Arr.sortBy(byCloseness),
  );
};

const relocate = (pass: Pass, need: Need): Pass => {
  const { note } = need;
  const freed = new Set(pass.taken);
  freed.delete(keyOf(note.start, note.pitch));
  return Option.match(Arr.head(candidatesFor({ ...need, taken: freed })), {
    onNone: () => ({ ...pass, taken: freed, dropped: pass.dropped + ONE }),
    onSome: (pitch) => ({
      kept: [...pass.kept, { ...note, pitch }],
      taken: freed.add(keyOf(note.start, pitch)),
      moved: pass.moved + ONE,
      dropped: pass.dropped,
    }),
  });
};

const visit =
  (setting: Setting) =>
  (pass: Pass, note: PlannedNote): Pass => {
    const against = over(setting.index, note);
    if (clashesWith(note.pitch, against)) {
      const chord = chordAt(setting.harmony, note.start);
      return relocate(pass, { note, chord, against, taken: pass.taken });
    }
    return { ...pass, kept: [...pass.kept, note] };
  };

const startingPass = (notes: readonly PlannedNote[]): Pass => ({
  kept: [],
  taken: new Set(
    pipe(
      notes,
      Arr.map((note) => keyOf(note.start, note.pitch)),
    ),
  ),
  moved: NONE,
  dropped: NONE,
});

const repairTrack = (notes: readonly PlannedNote[], setting: Setting): Pass => {
  const step = visit(setting);
  let pass = startingPass(notes);
  for (const note of notes) {
    pass = step(pass, note);
  }
  return pass;
};

const isAccompaniment = (track: Track): boolean =>
  pipe(
    ACCOMPANIMENT,
    Arr.some((part) => part === track),
  );

export const consonantScore = (score: Score, harmony: Harmony): Consonant => {
  const setting = { index: melodyIndex(score), harmony };
  const passes = pipe(
    ACCOMPANIMENT,
    Arr.map((track) => [track, repairTrack(score[track], setting)] as const),
  );
  const kept = pipe(
    passes,
    Arr.flatMap(([track, pass]) =>
      pipe(
        pass.kept,
        Arr.map((note) => ({ ...note, track })),
      ),
    ),
  );
  const others = pipe(
    voicedOf(score),
    Arr.filter((note) => !isAccompaniment(note.track)),
  );
  return {
    score: scoreOf([...others, ...kept]),
    repaired: Rec.fromEntries(
      pipe(
        passes,
        Arr.map(
          ([track, pass]) =>
            [track, { moved: pass.moved, dropped: pass.dropped, total: pass.kept.length }] as const,
        ),
      ),
    ),
  };
};
