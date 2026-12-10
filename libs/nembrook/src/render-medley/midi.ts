import { Array as Arr, Boolean as Bool, Option, Order, pipe } from "effect";

import { STEPS_PER_BAR, STEPS_PER_BEAT } from "#/song/index.ts";

import type { Plan } from "./plan.ts";
import type { DrumHit, PlannedNote } from "./score.ts";
import { NONE, ONE } from "./units.ts";
import { CONTROLLER, DRUM_CHANNEL, DRUM_NOTES, DRUM_VOICE, FINE_TUNE, VOICES } from "./voices.ts";
import type { Control, Voice } from "./voices.ts";

/** @hime5 nembrook.midi.ticks-per-quarter */
export const TICKS_PER_QUARTER = 480;

/** @hime5 nembrook.midi.drums */
export const DRUMS = "Drums";

/** @hime5 nembrook.midi.ticks-per-step */
const TICKS_PER_STEP = TICKS_PER_QUARTER / STEPS_PER_BEAT;

/** @hime5 nembrook.render-medley.midi.timing */
export interface Timing {
  readonly scale: number;
  readonly lead: number;
}

/** @hime5 nembrook.midi.natural-timing */
export const NATURAL_TIMING: Timing = { scale: 1, lead: 0 };

const tickOf = (step: number, timing: Timing): number =>
  Math.round(step * TICKS_PER_STEP * timing.scale) + timing.lead;

/** @hime5 nembrook.midi.drum-release */
const DRUM_RELEASE = 30;

/** @hime5 nembrook.midi.centre */
const CENTRE = 8192;

/** @hime5 nembrook.midi.cents */
const CENTS = 100;

/** @hime5 nembrook.midi.seven-bits */
const SEVEN_BITS = 128;

/** @hime5 nembrook.render-medley.midi.tick-event */
export interface TickEvent {
  readonly tick: number;
  readonly on: boolean;
  readonly pitch: number;
  readonly velocity: number;
}

/** @hime5 nembrook.render-medley.midi.midi-track */
export interface MidiTrack {
  readonly name: string;
  readonly channel: number;
  readonly program: number;
  readonly controls: readonly Control[];
  readonly events: readonly TickEvent[];
}

const byTime = Order.combine(
  Order.mapInput(Order.Number, (event: TickEvent) => event.tick),
  Order.mapInput(Order.Number, (event: TickEvent) => Number(event.on)),
);

const tuneControls = (cents: number): readonly Control[] => {
  const value = Math.round(CENTRE + (cents / CENTS) * CENTRE);
  return [
    { controller: CONTROLLER.rpnMsb, value: FINE_TUNE.msb },
    { controller: CONTROLLER.rpnLsb, value: FINE_TUNE.lsb },
    { controller: CONTROLLER.dataMsb, value: Math.floor(value / SEVEN_BITS) },
    { controller: CONTROLLER.dataLsb, value: value % SEVEN_BITS },
    { controller: CONTROLLER.rpnMsb, value: FINE_TUNE.null },
    { controller: CONTROLLER.rpnLsb, value: FINE_TUNE.null },
  ];
};

const noteEvents = (note: PlannedNote, timing: Timing): readonly TickEvent[] => {
  const on = tickOf(note.start, timing);
  const off = Math.max(on + ONE, tickOf(note.start + note.len, timing));
  return [
    { tick: on, on: true, pitch: note.pitch, velocity: note.vel },
    { tick: off, on: false, pitch: note.pitch, velocity: NONE },
  ];
};

const voiceTrack = (voice: Voice, notes: readonly PlannedNote[], timing: Timing): MidiTrack => ({
  name: voice.track,
  channel: voice.channel,
  program: voice.program,
  controls: [
    { controller: CONTROLLER.volume, value: voice.volume },
    { controller: CONTROLLER.pan, value: voice.pan },
    ...voice.controls,
    ...Bool.match(voice.tune === NONE, {
      onFalse: () => tuneControls(voice.tune),
      onTrue: () => [],
    }),
  ],
  events: pipe(
    notes,
    Arr.flatMap((note) => noteEvents(note, timing)),
    Arr.sortBy(byTime),
  ),
});

const drumEvents = (hit: DrumHit, timing: Timing): readonly TickEvent[] => {
  const on = tickOf(hit.bar * STEPS_PER_BAR + hit.step, timing);
  const pitch = DRUM_NOTES[hit.track];
  return [
    { tick: on, on: true, pitch, velocity: hit.vel },
    { tick: on + DRUM_RELEASE * timing.scale, on: false, pitch, velocity: NONE },
  ];
};

const drumTrack = (hits: readonly DrumHit[], timing: Timing): MidiTrack => ({
  name: DRUMS,
  channel: DRUM_CHANNEL,
  program: DRUM_VOICE.program,
  controls: [
    { controller: CONTROLLER.bank, value: NONE },
    { controller: CONTROLLER.volume, value: DRUM_VOICE.volume },
  ],
  events: pipe(
    hits,
    Arr.flatMap((hit) => drumEvents(hit, timing)),
    Arr.sortBy(byTime),
  ),
});

export const midiTracks = (
  plan: Plan,
  only: Option.Option<string>,
  timing: Timing = NATURAL_TIMING,
): readonly MidiTrack[] => {
  const wanted = (name: string): boolean =>
    Option.match(only, { onNone: () => true, onSome: (chosen) => chosen === name });
  return [
    ...pipe(
      VOICES,
      Arr.filter((voice) => wanted(voice.track)),
      Arr.map((voice) => voiceTrack(voice, plan.notes[voice.track], timing)),
    ),
    ...Bool.match(wanted(DRUMS), {
      onFalse: () => [],
      onTrue: () => [drumTrack(plan.hits, timing)],
    }),
  ];
};
