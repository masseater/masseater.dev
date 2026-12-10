import { Array as Arr, Record as Rec, pipe } from "effect";

import { DRUM_CHANNEL, DRUM_NOTES, DRUM_VOICE, VOICES } from "./voices.ts";

/** @hime5 nembrook.coverage.lowest-pitch */
const LOWEST_PITCH = 24;

/** @hime5 nembrook.coverage.highest-pitch */
const HIGHEST_PITCH = 108;

/** @hime5 nembrook.coverage.loudest */
const LOUDEST = 127;

/** @hime5 nembrook.coverage.softest */
const SOFTEST = 1;

/** @hime5 nembrook.render-medley.coverage */
export interface Coverage {
  readonly channel: number;
  readonly program: number;
  readonly pitches: readonly number[];
  readonly velocities: readonly number[];
}

/** @hime5 nembrook.coverage.velocities */
const VELOCITIES = Arr.range(SOFTEST, LOUDEST);

export const coverage = (): readonly Coverage[] => [
  ...pipe(
    VOICES,
    Arr.map(({ channel, program }) => ({
      channel,
      program,
      pitches: Arr.range(LOWEST_PITCH, HIGHEST_PITCH),
      velocities: VELOCITIES,
    })),
  ),
  {
    channel: DRUM_CHANNEL,
    program: DRUM_VOICE.program,
    pitches: Arr.dedupe(Rec.values(DRUM_NOTES)),
    velocities: VELOCITIES,
  },
];
