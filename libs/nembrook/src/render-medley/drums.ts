import { Array as Arr, Boolean as Bool, pipe } from "effect";

import { BEATS_PER_BAR, STEPS_PER_BAR, STEPS_PER_BEAT } from "#/song/index.ts";

import { clampVelocity, DRUM_PART } from "./score.ts";
import type { DrumHit, DrumPart } from "./score.ts";
import type { Section } from "./sections.ts";
import { FIVE, NONE, ONE, SEVEN, THREE, TWO } from "./units.ts";

/** @hime5 nembrook.drums.seed */
const SEED = 1704;

/** @hime5 nembrook.drums.kick-downbeat */
const KICK_DOWNBEAT = 124;

/** @hime5 nembrook.drums.kick-velocity */
const KICK_VELOCITY = 116;

/** @hime5 nembrook.drums.snare-velocity */
const SNARE_VELOCITY = 112;

/** @hime5 nembrook.drums.clap-velocity */
const CLAP_VELOCITY = 96;

/** @hime5 nembrook.drums.ghost-mid */
const GHOST_MID = 44;

/** @hime5 nembrook.drums.ghost-last */
const GHOST_LAST = 40;

/** @hime5 nembrook.drums.fill-base */
const FILL_BASE = 46;

/** @hime5 nembrook.drums.fill-rise */
const FILL_RISE = 50;

/** @hime5 nembrook.drums.open-hat */
const OPEN_HAT = 82;

/** @hime5 nembrook.drums.hat */
const HAT = 70;

/** @hime5 nembrook.drums.sixteenth-accent */
const SIXTEENTH_ACCENT = 52;

/** @hime5 nembrook.drums.sixteenth */
const SIXTEENTH = 38;

/** @hime5 nembrook.drums.cymbal */
const CYMBAL = 110;

/** @hime5 nembrook.drums.end-kick */
const END_KICK = 100;

/** @hime5 nembrook.drums.end-snare */
const END_SNARE = 72;

/** @hime5 nembrook.drums.end-cymbal */
const END_CYMBAL = 70;

/** @hime5 nembrook.drums.multiplier */
const MULTIPLIER = 1_664_525;

/** @hime5 nembrook.drums.increment */
const INCREMENT = 1_013_904_223;

/** @hime5 nembrook.drums.modulus */
const MODULUS = 4_294_967_296;

/** @hime5 nembrook.drums.last-step */
const LAST_STEP = STEPS_PER_BAR - ONE;

/** @hime5 nembrook.drums.busy-from */
const BUSY_FROM = 2;

/** @hime5 nembrook.drums.big-section */
const BIG_SECTION = 8;

/** @hime5 nembrook.drums.fill-offset */
const FILL_OFFSET = 3;

/** @hime5 nembrook.drums.shape-count */
const SHAPE_COUNT = 3;

/** @hime5 nembrook.render-medley.drums.jitter */
export type Jitter = (spread: number) => number;

export const drumJitter = (): Jitter => {
  let state = SEED;
  const draw = (): number => {
    state = (state * MULTIPLIER + INCREMENT) % MODULUS;
    return state / MODULUS;
  };
  return (spread) => (draw() + draw() - ONE) * spread;
};

const stepsFrom = (first: number): readonly number[] => Arr.range(first, LAST_STEP);

/** @hime5 nembrook.drums.shapes */
const SHAPES: readonly (readonly number[])[] = [
  stepsFrom(LAST_STEP - TWO),
  [LAST_STEP - FIVE, ...stepsFrom(LAST_STEP - THREE)],
  [LAST_STEP - SEVEN, ...stepsFrom(LAST_STEP - FIVE)],
];

/** @hime5 nembrook.render-medley.drums.place */
interface Place {
  readonly bar: number;
  readonly step: number;
}

const hit = (track: DrumPart, place: Place, vel: number): DrumHit => ({
  track,
  bar: place.bar,
  step: place.step,
  vel: clampVelocity(vel),
});

const fillOf = (index: number): readonly number[] =>
  SHAPES[(index * TWO + ONE) % SHAPE_COUNT] ?? [];

const fillBars = (sections: readonly Section[]): ReadonlyMap<number, readonly number[]> => {
  const fills = new Map<number, readonly number[]>();
  for (const [index, section] of sections.entries()) {
    fills.set(section.at + section.bars - ONE, fillOf(index));
    if (section.bars >= BIG_SECTION) {
      fills.set(section.at + FILL_OFFSET, SHAPES[NONE] ?? []);
    }
  }
  return fills;
};

/** @hime5 nembrook.drums.beat-steps */
const beatSteps = pipe(
  Arr.range(NONE, BEATS_PER_BAR - ONE),
  Arr.map((beat) => beat * STEPS_PER_BEAT),
);

/** @hime5 nembrook.drums.backbeat */
const backbeat = pipe(
  [ONE, THREE],
  Arr.map((beat) => beat * STEPS_PER_BEAT),
);

/** @hime5 nembrook.drums.backbeat-spread */
const BACKBEAT_SPREAD = 4;

/** @hime5 nembrook.drums.wide */
const WIDE = FIVE + ONE;

const kicks = (bar: number, jitter: Jitter): readonly DrumHit[] =>
  pipe(
    beatSteps,
    Arr.map((step) =>
      hit(
        DRUM_PART.kick,
        { bar, step },
        Bool.match(step === NONE, { onFalse: () => KICK_VELOCITY, onTrue: () => KICK_DOWNBEAT }) +
          jitter(THREE),
      ),
    ),
  );

const snares = (bar: number, jitter: Jitter): readonly DrumHit[] =>
  pipe(
    backbeat,
    Arr.flatMap((step) => [
      hit(DRUM_PART.snare, { bar, step }, SNARE_VELOCITY + jitter(BACKBEAT_SPREAD)),
      ...Bool.match(bar >= BUSY_FROM, {
        onFalse: () => [],
        onTrue: () => [hit(DRUM_PART.clap, { bar, step }, CLAP_VELOCITY + jitter(BACKBEAT_SPREAD))],
      }),
    ]),
  );

const ghosts = (bar: number, jitter: Jitter): readonly DrumHit[] => {
  const odd = bar % TWO === ONE;
  return [
    ...Bool.match(odd, {
      onFalse: () => [],
      onTrue: () => [hit(DRUM_PART.snare, { bar, step: SEVEN }, GHOST_MID + jitter(WIDE))],
    }),
    hit(
      DRUM_PART.snare,
      { bar, step: Bool.match(odd, { onFalse: () => LAST_STEP, onTrue: () => LAST_STEP - FIVE }) },
      GHOST_LAST + jitter(WIDE),
    ),
  ];
};

const fillSnares = (bar: number, fill: readonly number[]): readonly DrumHit[] =>
  pipe(
    fill,
    Arr.flatMap((step, index) =>
      Bool.match(backbeat.includes(step), {
        onFalse: () => [
          hit(
            DRUM_PART.snare,
            { bar, step },
            FILL_BASE + (FILL_RISE * index) / Math.max(ONE, fill.length - ONE),
          ),
        ],
        onTrue: () => [],
      }),
    ),
  );

const hats = (bar: number, fillFrom: number, jitter: Jitter): readonly DrumHit[] => {
  const open = pipe(
    beatSteps,
    Arr.map((step) => step + TWO),
    Arr.filter((step) => step < fillFrom),
    Arr.map((step) => hit(DRUM_PART.openHat, { bar, step }, OPEN_HAT + jitter(FIVE))),
  );
  const closed = pipe(
    beatSteps,
    Arr.map((step) => hit(DRUM_PART.hat, { bar, step }, HAT + jitter(WIDE))),
  );
  const sixteenths = pipe(
    beatSteps,
    Arr.flatMap((step) => [step + ONE, step + THREE]),
    Arr.filter((step) => bar >= BUSY_FROM && step < fillFrom),
    Arr.map((step) =>
      hit(
        DRUM_PART.hat16,
        { bar, step },
        Bool.match(step % STEPS_PER_BEAT === THREE, {
          onFalse: () => SIXTEENTH,
          onTrue: () => SIXTEENTH_ACCENT,
        }) + jitter(WIDE),
      ),
    ),
  );
  return [...open, ...closed, ...sixteenths];
};

const barHits = (bar: number, fill: readonly number[], jitter: Jitter): readonly DrumHit[] => {
  const fillFrom = fill[NONE] ?? STEPS_PER_BAR;
  const ghostNotes = Bool.match(fill.length > NONE, {
    onFalse: () => ghosts(bar, jitter),
    onTrue: () => [],
  });
  return [
    ...kicks(bar, jitter),
    ...snares(bar, jitter),
    ...ghostNotes,
    ...fillSnares(bar, fill),
    ...hats(bar, fillFrom, jitter),
  ];
};

export const drumsOf = (
  sections: readonly Section[],
  bars: number,
  jitter: Jitter,
): readonly DrumHit[] => {
  const fills = fillBars(sections);
  return [
    ...pipe(
      Arr.range(NONE, bars - ONE),
      Arr.flatMap((bar) => barHits(bar, fills.get(bar) ?? [], jitter)),
    ),
    ...pipe(
      sections,
      Arr.map((section) => hit(DRUM_PART.cymbal, { bar: section.at, step: NONE }, CYMBAL)),
    ),
    hit(DRUM_PART.kick, { bar: bars, step: NONE }, END_KICK),
    hit(DRUM_PART.snare, { bar: bars, step: NONE }, END_SNARE),
    hit(DRUM_PART.cymbal, { bar: bars, step: NONE }, END_CYMBAL),
  ];
};
