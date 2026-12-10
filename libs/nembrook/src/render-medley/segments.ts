import { Array as Arr, Option, pipe } from "effect";

import { SILENT, isSilent } from "./chords.ts";
import type { PlanChord } from "./chords.ts";
import { NONE } from "./units.ts";

/** @hime5 nembrook.render-medley.segments.segment */
export interface Segment {
  readonly at: number;
  readonly len: number;
  readonly chord: PlanChord;
}

/** @hime5 nembrook.render-medley.segments.harmony */
export interface Harmony {
  readonly segments: readonly Segment[];
  readonly end: number;
  readonly rewritten: number;
}

/** @hime5 nembrook.segments.no-segment */
const NO_SEGMENT: Segment = { at: NONE, len: NONE, chord: SILENT };

export const segmentAt = (harmony: Harmony, step: number): Segment =>
  pipe(
    harmony.segments,
    Arr.findLast((segment) => segment.at <= step && step < segment.at + segment.len),
    Option.orElse(() =>
      pipe(
        harmony.segments,
        Arr.findLast((segment) => segment.at <= step),
      ),
    ),
    Option.getOrElse(() => NO_SEGMENT),
  );

export const chordAt = (harmony: Harmony, step: number): PlanChord =>
  segmentAt(harmony, step).chord;

export const silentAt = (harmony: Harmony, step: number): boolean =>
  step >= harmony.end || isSilent(chordAt(harmony, step));
