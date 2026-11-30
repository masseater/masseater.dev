import { Array as Arr, Record as Rec, pipe } from "effect";

import { DRUM_CHANNEL, DRUM_NOTES, DRUM_VOICE, VOICES } from "./voices.ts";

const LOWEST_PITCH = 24;
const HIGHEST_PITCH = 108;
const LOUDEST = 127;
const SOFTEST = 1;

export interface Coverage {
  readonly channel: number;
  readonly program: number;
  readonly pitches: readonly number[];
  readonly velocities: readonly number[];
}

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
