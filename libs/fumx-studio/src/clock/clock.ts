import type { Bar, Song } from "@r_masseater/fumx";
import { TICKS_PER_WHOLE } from "@r_masseater/fumx";
import { Array as Arr, Option, pipe } from "effect";

/** @hime5 fumx-studio.clock.seconds-per-minute */
const SECONDS_PER_MINUTE = 60;

/** @hime5 fumx-studio.clock.quarters-per-whole */
const QUARTERS_PER_WHOLE = 4;

/** @hime5 fumx-studio.clock.ticks-per-quarter */
const TICKS_PER_QUARTER = TICKS_PER_WHOLE / QUARTERS_PER_WHOLE;

/** @hime5 fumx-studio.clock.pair */
const PAIR = 2;

/** @hime5 fumx-studio.clock.none */
const NONE = 0;

/** @hime5 fumx-studio.clock.one */
const ONE = 1;

/** @hime5 fumx-studio.clock.steady */
const STEADY = 1e-9;

/** @hime5 fumx-studio.clock.clock.span */
interface Span {
  readonly start: number;
  readonly length: number;
  readonly from: number;
  readonly to: number;
}

/** @hime5 fumx-studio.clock.clock.timed */
interface Timed extends Span {
  readonly seconds: number;
}

const secondsAcross =
  ({ length, from, to }: Span) =>
  (ticks: number): number => {
    const quarters = ticks / TICKS_PER_QUARTER;
    if (Math.abs(to - from) < STEADY) {
      return (quarters * SECONDS_PER_MINUTE) / from;
    }
    const slope = (to - from) / (length / TICKS_PER_QUARTER);
    return (SECONDS_PER_MINUTE / slope) * Math.log((from + slope * quarters) / from);
  };

const stepSpans = (bar: Bar): readonly Span[] =>
  pipe(
    bar.tempoSteps,
    Arr.map((step): Span => ({
      start: bar.start + step.offset,
      length: step.length,
      from: step.bpm,
      to: Option.getOrElse(step.target, () => step.bpm),
    })),
  );

const rampedEnd = (bar: Bar): number =>
  Option.match(bar.tempo.ramp, {
    onNone: () => bar.tempo.bpm,
    onSome: (ramp) => bar.tempo.bpm + (ramp.bpm - bar.tempo.bpm) / ramp.bars,
  });

const barSpans = (bar: Bar): readonly Span[] => {
  if (Arr.isReadonlyArrayNonEmpty(bar.tempoSteps)) {
    return stepSpans(bar);
  }
  return [{ start: bar.start, length: bar.length, from: bar.tempo.bpm, to: rampedEnd(bar) }];
};

const timedOf = (spans: readonly Span[]): readonly Timed[] =>
  pipe(
    spans,
    Arr.mapAccum(NONE, (seconds, span): readonly [number, Timed] => [
      seconds + secondsAcross(span)(span.length),
      { ...span, seconds },
    ]),
    ([, timed]) => timed,
  );

const swungIn =
  (ticks: number) =>
  ({ grid, amount }: Readonly<{ grid: number; amount: number }>): number => {
    const pair = grid * PAIR;
    const base = Math.floor(ticks / pair) * pair;
    const within = ticks - base;
    const split = pair * amount;
    if (within < grid) {
      return base + within * (split / grid);
    }
    return base + split + (within - grid) * ((pair - split) / grid);
  };

const swungOf =
  (song: Song) =>
  (ticks: number): number =>
    pipe(
      song.groove,
      Option.map(swungIn(ticks)),
      Option.getOrElse(() => ticks),
    );

/** @hime5 fumx-studio.clock.clock */
export interface Clock {
  readonly secondsAt: (ticks: number) => number;
  readonly end: number;
}

/** @hime5 fumx-studio.clock.resting */
const RESTING: Timed = { start: NONE, length: NONE, from: ONE, to: ONE, seconds: NONE };

const plainOf =
  (timed: readonly Timed[]) =>
  (ticks: number): number => {
    const span = pipe(
      timed,
      Arr.findLast((each) => each.start <= ticks),
      Option.getOrElse(() => RESTING),
    );
    return span.seconds + secondsAcross(span)(ticks - span.start);
  };

export const clockOf = (song: Song): Clock => {
  const spans = pipe(song.bars, Arr.flatMap(barSpans));
  const timed = timedOf(spans);
  const last = pipe(
    Arr.last(timed),
    Option.getOrElse(() => RESTING),
  );
  const plain = plainOf(timed);
  const swung = swungOf(song);
  return {
    secondsAt: (ticks) => plain(swung(ticks)),
    end: plain(last.start + last.length),
  };
};

export const nudged =
  (seconds: number) =>
  (nudge: number): number =>
    seconds + nudge;
