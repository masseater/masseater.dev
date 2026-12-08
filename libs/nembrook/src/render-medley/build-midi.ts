import type { Option } from "effect";
import { MIDIBuilder } from "spessasynth_core";

import { NATURAL_TIMING, TICKS_PER_QUARTER, midiTracks } from "#/render-medley/midi.ts";
import type { MidiTrack, Timing } from "#/render-medley/midi.ts";
import type { Plan } from "#/render-medley/plan.ts";
import { SYNC } from "#/render-medley/voices.ts";

/** @hime5 nembrook.build-midi.format */
const FORMAT = 1;

/** @hime5 nembrook.build-midi.sync-release */
const SYNC_RELEASE = 1;

/** @hime5 nembrook.build-midi.setup-tick */
const SETUP_TICK = 0;

const writeTrack = (builder: MIDIBuilder, track: MidiTrack, index: number): void => {
  builder.addTrack(track.name);
  builder.programChange(SETUP_TICK, index, track.channel, track.program);
  for (const control of track.controls) {
    builder.controllerChange(SETUP_TICK, index, track.channel, control.controller, control.value);
  }
  for (const event of track.events) {
    if (event.on) {
      builder.noteOn(event.tick, index, track.channel, event.pitch, event.velocity);
    } else {
      builder.noteOff(event.tick, index, track.channel, event.pitch);
    }
  }
};

export const buildMidi = (
  plan: Plan,
  only: Option.Option<string>,
  timing: Timing = NATURAL_TIMING,
): MIDIBuilder => {
  const builder = new MIDIBuilder({
    timeDivision: TICKS_PER_QUARTER * timing.scale,
    initialTempo: plan.bpm,
    format: FORMAT,
    name: "medley",
  });
  const tracks = midiTracks(plan, only, timing);
  for (const [position, track] of tracks.entries()) {
    writeTrack(builder, track, position + SYNC_RELEASE);
  }
  const sync = tracks.length + SYNC_RELEASE;
  builder.addTrack("sync");
  builder.noteOn(SETUP_TICK, sync, SYNC.channel, SYNC.pitch, SYNC.velocity);
  builder.noteOff(SYNC_RELEASE, sync, SYNC.channel, SYNC.pitch);
  return builder;
};

export const midiBytes = (builder: MIDIBuilder): Uint8Array => new Uint8Array(builder.writeMIDI());
