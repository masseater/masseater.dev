import { Array as Arr, Order, pipe, Number as Num } from "effect";

import { ONE } from "./units.ts";

const STEP_DIGITS = 3;

export const TRACKS = ["Lead", "Counter", "Bass", "Pad", "Stab", "Arp", "Arp 2", "Run"] as const;

export type Track = (typeof TRACKS)[number];

export interface Span {
  readonly pitch: number;
  readonly start: number;
  readonly len: number;
}

export interface PlannedNote extends Span {
  readonly vel: number;
}

export interface Voiced extends PlannedNote {
  readonly track: Track;
}

export type Score = Readonly<Record<Track, readonly PlannedNote[]>>;

export const DRUM_PARTS = ["Kick", "Snare", "Clap", "Hat", "Hat 16", "Open Hat", "Cymbal"] as const;

export type DrumPart = (typeof DRUM_PARTS)[number];

export interface DrumHit {
  readonly track: DrumPart;
  readonly bar: number;
  readonly step: number;
  readonly vel: number;
}

const MAX_VELOCITY = 127;

export const clampVelocity = (velocity: number): number =>
  Num.clamp(Math.round(velocity), { minimum: ONE, maximum: MAX_VELOCITY });

export const roundStep = (step: number): number => Num.round(step, STEP_DIGITS);

export const voiced = (note: Voiced): Voiced => ({
  track: note.track,
  pitch: note.pitch,
  start: roundStep(note.start),
  len: roundStep(note.len),
  vel: clampVelocity(note.vel),
});

const plain = (note: Voiced): PlannedNote => ({
  pitch: note.pitch,
  start: note.start,
  len: note.len,
  vel: note.vel,
});

export const scoreOf = (notes: readonly Voiced[]): Score => {
  const of = (track: Track): readonly PlannedNote[] =>
    pipe(
      notes,
      Arr.filter((note) => note.track === track),
      Arr.map(plain),
    );
  return {
    Lead: of("Lead"),
    Counter: of("Counter"),
    Bass: of("Bass"),
    Pad: of("Pad"),
    Stab: of("Stab"),
    Arp: of("Arp"),
    "Arp 2": of("Arp 2"),
    Run: of("Run"),
  };
};

export const voicedOf = (score: Score): readonly Voiced[] =>
  pipe(
    TRACKS,
    Arr.flatMap((track) =>
      pipe(
        score[track],
        Arr.map((note) => ({
          track,
          pitch: note.pitch,
          start: note.start,
          len: note.len,
          vel: note.vel,
        })),
      ),
    ),
  );

export const byStart: Order.Order<{ readonly start: number }> = Order.mapInput(
  Order.Number,
  (note) => note.start,
);
