import { MIDIControllers } from "spessasynth_core";
import type { MIDIController } from "spessasynth_core";

import type { DrumPart, Track } from "./score.ts";

export interface Control {
  readonly controller: MIDIController;
  readonly value: number;
}

export interface Voice {
  readonly track: Track;
  readonly channel: number;
  readonly program: number;
  readonly volume: number;
  readonly pan: number;
  readonly controls: readonly Control[];
  readonly tune: number;
}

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

export const FINE_TUNE = { msb: 0, lsb: 1, null: 127 };

export const VOICES: readonly Voice[] = [
  {
    track: "Lead",
    channel: 0,
    program: 87,
    volume: 100,
    pan: 64,
    controls: [{ controller: CONTROLLER.attack, value: 100 }],
    tune: 0,
  },
  { track: "Counter", channel: 1, program: 84, volume: 84, pan: 76, controls: [], tune: -10 },
  { track: "Bass", channel: 2, program: 38, volume: 104, pan: 64, controls: [], tune: 0 },
  { track: "Pad", channel: 3, program: 89, volume: 66, pan: 64, controls: [], tune: 0 },
  { track: "Stab", channel: 4, program: 62, volume: 70, pan: 50, controls: [], tune: 0 },
  { track: "Arp", channel: 5, program: 11, volume: 72, pan: 38, controls: [], tune: 0 },
  { track: "Arp 2", channel: 6, program: 9, volume: 62, pan: 90, controls: [], tune: 0 },
  { track: "Run", channel: 7, program: 82, volume: 54, pan: 64, controls: [], tune: -9 },
];

export const DRUM_CHANNEL = 9;

export const DRUM_VOICE = { program: 24, volume: 104 };

export const DRUM_NOTES: Readonly<Record<DrumPart, number>> = {
  Kick: 36,
  Snare: 38,
  Clap: 39,
  Hat: 42,
  "Hat 16": 42,
  "Open Hat": 46,
  Cymbal: 49,
};

export const SYNC = { channel: 15, pitch: 60, velocity: 1 };
