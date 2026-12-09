import { Array as Arr, pipe } from "effect";

import { STEPS_PER_BAR } from "#/song/index.ts";

import { roundStep } from "./score.ts";
import type { Score, Track } from "./score.ts";
import {
  ACCOMPANIMENT,
  MIN_OVERLAP,
  clashPair,
  indexOf,
  melodyIndex,
  near,
  over,
  overlapOf,
} from "./sounding.ts";
import type { Index } from "./sounding.ts";
import { ONE } from "./units.ts";

/** @hime5 nembrook.clashes.bass-min-len */
const BASS_MIN_LEN = 2.5;

/** @hime5 nembrook.render-medley.clashes.clash */
export interface Clash {
  readonly first: Track;
  readonly second: Track;
  readonly at: number;
  readonly steps: number;
}

const accompanimentClashes = (score: Score, index: Index): readonly Clash[] =>
  pipe(
    ACCOMPANIMENT,
    Arr.flatMap((track) =>
      pipe(
        score[track],
        Arr.flatMap((note) =>
          pipe(
            over(index, note),
            Arr.filter((other) => clashPair(note.pitch, other.pitch)),
            Arr.map((other) => ({
              first: other.part,
              second: track,
              at: Math.max(note.start, other.start),
              steps: overlapOf(note, other),
            })),
          ),
        ),
      ),
    ),
  );

const bassClashes = (score: Score, index: Index): readonly Clash[] =>
  pipe(
    score.Bass,
    Arr.flatMap((note) =>
      pipe(
        near(index, note),
        Arr.filter(
          (other) =>
            other.len >= BASS_MIN_LEN &&
            overlapOf(note, other) >= ONE &&
            clashPair(note.pitch, other.pitch),
        ),
        Arr.map((other) => ({
          first: other.part,
          second: "Bass" as const,
          at: Math.max(note.start, other.start),
          steps: overlapOf(note, other),
        })),
      ),
    ),
  );

const counterClashes = (score: Score): readonly Clash[] => {
  const leads = indexOf(
    pipe(
      score.Lead,
      Arr.map((note) => ({ ...note, part: "Lead" as const })),
    ),
  );
  return pipe(
    score.Counter,
    Arr.flatMap((note) =>
      pipe(
        near(leads, note),
        Arr.filter(
          (other) => overlapOf(note, other) >= MIN_OVERLAP && clashPair(note.pitch, other.pitch),
        ),
        Arr.map((other) => ({
          first: "Counter" as const,
          second: "Lead" as const,
          at: Math.max(note.start, other.start),
          steps: overlapOf(note, other),
        })),
      ),
    ),
  );
};

export const clashesOf = (score: Score): readonly Clash[] => {
  const index = melodyIndex(score);
  return [
    ...accompanimentClashes(score, index),
    ...bassClashes(score, index),
    ...counterClashes(score),
  ];
};

export const clashLine = (clash: Clash, offset: number): string =>
  `bar ${Math.floor(clash.at / STEPS_PER_BAR) + offset + ONE}: ${clash.first} against ${clash.second} for ${roundStep(clash.steps)} steps`;
