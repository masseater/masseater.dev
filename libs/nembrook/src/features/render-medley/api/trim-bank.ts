import { Array as Arr, Effect, pipe } from "effect";
import { BasicMIDI, MIDIBuilder } from "spessasynth_core";

import { loadBank } from "#/features/render-medley/api/synthesize.ts";
import type { RenderFailed } from "#/features/render-medley/api/synthesize.ts";
import { coverage } from "#/features/render-medley/model/coverage.ts";
import type { Coverage } from "#/features/render-medley/model/coverage.ts";
import { TICKS_PER_QUARTER } from "#/features/render-medley/model/midi.ts";

const FORMAT = 1;
const TEMPO = 120;
const SETUP_TICK = 0;
const NOTE_TICKS = 2;
const RELEASE = 1;

const writePart = (builder: MIDIBuilder, part: Coverage, track: number): void => {
  builder.addTrack(`part ${track}`);
  builder.programChange(SETUP_TICK, track, part.channel, part.program);
  const hits = pipe(
    part.pitches,
    Arr.flatMap((pitch) =>
      pipe(
        part.velocities,
        Arr.map((velocity) => ({ pitch, velocity })),
      ),
    ),
  );
  for (const [index, hit] of hits.entries()) {
    const tick = index * NOTE_TICKS;
    builder.noteOn(tick, track, part.channel, hit.pitch, hit.velocity);
    builder.noteOff(tick + RELEASE, track, part.channel, hit.pitch);
  }
};

const coverageMidi = (): BasicMIDI => {
  const builder = new MIDIBuilder({
    timeDivision: TICKS_PER_QUARTER,
    initialTempo: TEMPO,
    format: FORMAT,
    name: "coverage",
  });
  for (const [index, part] of coverage().entries()) {
    writePart(builder, part, index + RELEASE);
  }
  return BasicMIDI.fromArrayBuffer(builder.writeMIDI());
};

export const trimmedSoundFont = (soundFont: Uint8Array): Effect.Effect<Uint8Array, RenderFailed> =>
  loadBank(soundFont).pipe(
    Effect.map((bank) => {
      bank.trim(coverageMidi().getUsedProgramsAndKeys(bank));
      return new Uint8Array(bank.writeSF2());
    }),
  );
