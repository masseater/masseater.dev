import { Array as Arr, Boolean as Bool, pipe } from "effect";

import { BEATS_PER_BAR, STEPS_PER_BAR, STEPS_PER_BEAT } from "#/entities/song/index.ts";

import { clampVelocity } from "./score.ts";
import type { DrumHit, DrumPart } from "./score.ts";
import type { Section } from "./sections.ts";
import { FIVE, NONE, ONE, SEVEN, THREE, TWO } from "./units.ts";

const SEED = 1704;
const KICK_DOWNBEAT = 124;
const KICK_VELOCITY = 116;
const SNARE_VELOCITY = 112;
const CLAP_VELOCITY = 96;
const GHOST_MID = 44;
const GHOST_LAST = 40;
const FILL_BASE = 46;
const FILL_RISE = 50;
const OPEN_HAT = 82;
const HAT = 70;
const SIXTEENTH_ACCENT = 52;
const SIXTEENTH = 38;
const CYMBAL = 110;
const END_KICK = 100;
const END_SNARE = 72;
const END_CYMBAL = 70;
const MULTIPLIER = 1_664_525;
const INCREMENT = 1_013_904_223;
const MODULUS = 4_294_967_296;
const LAST_STEP = STEPS_PER_BAR - ONE;
const BUSY_FROM = 2;
const BIG_SECTION = 8;
const FILL_OFFSET = 3;
const SHAPE_COUNT = 3;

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

const SHAPES: readonly (readonly number[])[] = [
  stepsFrom(LAST_STEP - TWO),
  [LAST_STEP - FIVE, ...stepsFrom(LAST_STEP - THREE)],
  [LAST_STEP - SEVEN, ...stepsFrom(LAST_STEP - FIVE)],
];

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

const beatSteps = pipe(
  Arr.range(NONE, BEATS_PER_BAR - ONE),
  Arr.map((beat) => beat * STEPS_PER_BEAT),
);

const backbeat = pipe(
  [ONE, THREE],
  Arr.map((beat) => beat * STEPS_PER_BEAT),
);

const BACKBEAT_SPREAD = 4;
const WIDE = FIVE + ONE;

const kicks = (bar: number, jitter: Jitter): readonly DrumHit[] =>
  pipe(
    beatSteps,
    Arr.map((step) =>
      hit(
        "Kick",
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
      hit("Snare", { bar, step }, SNARE_VELOCITY + jitter(BACKBEAT_SPREAD)),
      ...Bool.match(bar >= BUSY_FROM, {
        onFalse: () => [],
        onTrue: () => [hit("Clap", { bar, step }, CLAP_VELOCITY + jitter(BACKBEAT_SPREAD))],
      }),
    ]),
  );

const ghosts = (bar: number, jitter: Jitter): readonly DrumHit[] => {
  const odd = bar % TWO === ONE;
  return [
    ...Bool.match(odd, {
      onFalse: () => [],
      onTrue: () => [hit("Snare", { bar, step: SEVEN }, GHOST_MID + jitter(WIDE))],
    }),
    hit(
      "Snare",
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
            "Snare",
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
    Arr.map((step) => hit("Open Hat", { bar, step }, OPEN_HAT + jitter(FIVE))),
  );
  const closed = pipe(
    beatSteps,
    Arr.map((step) => hit("Hat", { bar, step }, HAT + jitter(WIDE))),
  );
  const sixteenths = pipe(
    beatSteps,
    Arr.flatMap((step) => [step + ONE, step + THREE]),
    Arr.filter((step) => bar >= BUSY_FROM && step < fillFrom),
    Arr.map((step) =>
      hit(
        "Hat 16",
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
      Arr.map((section) => hit("Cymbal", { bar: section.at, step: NONE }, CYMBAL)),
    ),
    hit("Kick", { bar: bars, step: NONE }, END_KICK),
    hit("Snare", { bar: bars, step: NONE }, END_SNARE),
    hit("Cymbal", { bar: bars, step: NONE }, END_CYMBAL),
  ];
};
