import { Array as Arr, Order, pipe, Number as Num } from "effect";

import { ONE } from "./units.ts";

/** @hime5 nembrook.score.step-digits */
const STEP_DIGITS = 3;

/** @hime5 nembrook.score.tracks-by-name */
export const TRACK = {
  lead: "Lead",
  counter: "Counter",
  bass: "Bass",
  pad: "Pad",
  stab: "Stab",
  arp: "Arp",
  arp2: "Arp 2",
  run: "Run",
} as const;

export const TRACKS = [
  TRACK.lead,
  TRACK.counter,
  TRACK.bass,
  TRACK.pad,
  TRACK.stab,
  TRACK.arp,
  TRACK.arp2,
  TRACK.run,
] as const;

export type Track = (typeof TRACKS)[number];

/** @hime5 nembrook.render-medley.score.span */
export interface Span {
  readonly pitch: number;
  readonly start: number;
  readonly len: number;
}

/** @hime5 nembrook.render-medley.score.planned-note */
export interface PlannedNote extends Span {
  readonly vel: number;
}

/** @hime5 nembrook.render-medley.score.voiced */
export interface Voiced extends PlannedNote {
  readonly track: Track;
}

/** @hime5 nembrook.render-medley.score */
export type Score = Readonly<Record<Track, readonly PlannedNote[]>>;

/** @hime5 nembrook.score.drum-parts-by-name */
export const DRUM_PART = {
  kick: "Kick",
  snare: "Snare",
  clap: "Clap",
  hat: "Hat",
  hat16: "Hat 16",
  openHat: "Open Hat",
  cymbal: "Cymbal",
} as const;

export const DRUM_PARTS = [
  DRUM_PART.kick,
  DRUM_PART.snare,
  DRUM_PART.clap,
  DRUM_PART.hat,
  DRUM_PART.hat16,
  DRUM_PART.openHat,
  DRUM_PART.cymbal,
] as const;

export type DrumPart = (typeof DRUM_PARTS)[number];

/** @hime5 nembrook.render-medley.score.drum-hit */
export interface DrumHit {
  readonly track: DrumPart;
  readonly bar: number;
  readonly step: number;
  readonly vel: number;
}

/** @hime5 nembrook.score.max-velocity */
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
    Lead: of(TRACK.lead),
    Counter: of(TRACK.counter),
    Bass: of(TRACK.bass),
    Pad: of(TRACK.pad),
    Stab: of(TRACK.stab),
    Arp: of(TRACK.arp),
    "Arp 2": of(TRACK.arp2),
    Run: of(TRACK.run),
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
