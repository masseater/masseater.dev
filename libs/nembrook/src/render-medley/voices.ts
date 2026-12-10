import { MIDIControllers } from "spessasynth_core";
import type { MIDIController } from "spessasynth_core";

import type { DrumPart, Track } from "./score.ts";
import { TRACK } from "./score.ts";

/** @hime5 nembrook.render-medley.voices.control */
export interface Control {
  readonly controller: MIDIController;
  readonly value: number;
}

/** @hime5 nembrook.render-medley.voices.voice */
export interface Voice {
  readonly track: Track;
  readonly channel: number;
  readonly program: number;
  readonly volume: number;
  readonly pan: number;
  readonly controls: readonly Control[];
  readonly tune: number;
}

/** @hime5 nembrook.voices.controller */
export const CONTROLLER = {
  bank: MIDIControllers.bankSelect,
  dataMsb: MIDIControllers.dataEntryMSB,
  volume: MIDIControllers.mainVolume,
  pan: MIDIControllers.pan,
  dataLsb: MIDIControllers.dataEntryLSB,
  rpnLsb: MIDIControllers.registeredParameterLSB,
  rpnMsb: MIDIControllers.registeredParameterMSB,
  attack: MIDIControllers.attackTime,
};

/** @hime5 nembrook.voices.fine-tune */
export const FINE_TUNE = { msb: 0, lsb: 1, null: 127 };

/** @hime5 nembrook.voices.voices */
export const VOICES: readonly Voice[] = [
  {
    track: TRACK.lead,
    channel: 0,
    program: 87,
    volume: 100,
    pan: 64,
    controls: [{ controller: CONTROLLER.attack, value: 100 }],
    tune: 0,
  },
  { track: TRACK.counter, channel: 1, program: 84, volume: 84, pan: 76, controls: [], tune: -10 },
  { track: TRACK.bass, channel: 2, program: 38, volume: 104, pan: 64, controls: [], tune: 0 },
  { track: TRACK.pad, channel: 3, program: 89, volume: 66, pan: 64, controls: [], tune: 0 },
  { track: TRACK.stab, channel: 4, program: 62, volume: 70, pan: 50, controls: [], tune: 0 },
  { track: TRACK.arp, channel: 5, program: 11, volume: 72, pan: 38, controls: [], tune: 0 },
  { track: TRACK.arp2, channel: 6, program: 9, volume: 62, pan: 90, controls: [], tune: 0 },
  { track: TRACK.run, channel: 7, program: 82, volume: 54, pan: 64, controls: [], tune: -9 },
];

/** @hime5 nembrook.voices.drum-channel */
export const DRUM_CHANNEL = 9;

/** @hime5 nembrook.voices.drum-voice */
export const DRUM_VOICE = { program: 24, volume: 104 };

/** @hime5 nembrook.voices.drum-notes */
export const DRUM_NOTES: Readonly<Record<DrumPart, number>> = {
  Kick: 36,
  Snare: 38,
  Clap: 39,
  Hat: 42,
  "Hat 16": 42,
  "Open Hat": 46,
  Cymbal: 49,
};

/** @hime5 nembrook.voices.sync */
export const SYNC = { channel: 15, pitch: 60, velocity: 1 };
