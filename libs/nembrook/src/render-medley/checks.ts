import { Array as Arr, Boolean as Bool, pipe } from "effect";

import { STEPS_PER_BAR, STEPS_PER_BEAT } from "#/song/index.ts";

import { isSilent } from "./chords.ts";
import { clashLine, clashesOf } from "./clashes.ts";
import { TRACKS } from "./score.ts";
import type { DrumHit, Score, Track } from "./score.ts";
import { chordAt } from "./segments.ts";
import type { Harmony } from "./segments.ts";
import { NONE, ONE, STEP_EPSILON, TWO } from "./units.ts";

/** @hime5 nembrook.render-medley.checks.checked */
export interface Checked {
  readonly score: Score;
  readonly hits: readonly DrumHit[];
  readonly harmony: Harmony;
  readonly bars: number;
  readonly offset: number;
}

const unless = (holds: boolean, message: string): readonly string[] =>
  Bool.match(holds, { onFalse: () => [message], onTrue: () => [] });

/** @hime5 nembrook.render-medley.checks.place */
interface Place {
  readonly bar: number;
  readonly step: number;
}

const struck = (hits: readonly DrumHit[], track: DrumHit["track"], place: Place): boolean =>
  pipe(
    hits,
    Arr.some((hit) => hit.track === track && hit.bar === place.bar && hit.step === place.step),
  );

const barProblems = (checked: Checked, bar: number): readonly string[] => {
  const label = `bar ${bar + checked.offset + ONE}`;
  const downbeat = bar * STEPS_PER_BAR;
  const bassed = pipe(
    checked.score.Bass,
    Arr.some((note) => note.start === downbeat),
  );
  return [
    ...unless(struck(checked.hits, "Kick", { bar, step: NONE }), `${label}: no kick on beat 1`),
    ...unless(
      struck(checked.hits, "Snare", { bar, step: STEPS_PER_BEAT }),
      `${label}: no snare on beat 2`,
    ),
    ...unless(
      isSilent(chordAt(checked.harmony, downbeat)) || bassed,
      `${label}: no bass on beat 1`,
    ),
  ];
};

const noteProblems = (score: Score, track: Track): readonly string[] =>
  pipe(
    score[track],
    Arr.flatMap((note) => [
      ...unless(
        Number.isFinite(note.pitch) && note.len > NONE,
        `${track}: bad note at ${note.start}`,
      ),
      ...unless(
        Math.abs(note.start * TWO - Math.round(note.start * TWO)) <= STEP_EPSILON,
        `${track}: note off the 32nd grid at ${note.start}`,
      ),
    ]),
  );

export const problemsOf = (checked: Checked): readonly string[] => [
  ...pipe(
    Arr.range(NONE, checked.bars - ONE),
    Arr.flatMap((bar) => barProblems(checked, bar)),
  ),
  ...pipe(
    TRACKS,
    Arr.flatMap((track) => noteProblems(checked.score, track)),
  ),
  ...pipe(
    clashesOf(checked.score),
    Arr.map((clash) => clashLine(clash, checked.offset)),
  ),
];
