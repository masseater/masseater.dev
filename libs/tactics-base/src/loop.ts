import type { BaseEvent } from "./brief.ts";
import type { Flag } from "./flag.ts";

/** @hime5 tactics-base.loop.loop */
export type Loop = Readonly<{ stop: () => void }>;

/** @hime5 tactics-base.loop.pace */
export type Pace = Readonly<{
  now: () => number;
  lively: () => boolean;
  stale: Flag;
  step: (time: number, tick: number) => void;
  draw: (time: number) => void;
  report: (event: BaseEvent) => void;
}>;

/** @hime5 tactics-base.loop.tally */
type Tally = Readonly<{ count: number; total: number; worst: number }>;

/** @hime5 tactics-base.loop.due */
type Due = Readonly<{ time: number; due: boolean }>;

/** @hime5 tactics-base.loop.ticks */
const TICKS = 10;

/** @hime5 tactics-base.loop.beats */
const BEATS = 20;

/** @hime5 tactics-base.loop.none */
const NONE = 0;

/** @hime5 tactics-base.loop.one */
const ONE = 1;

/** @hime5 tactics-base.loop.unseen */
const UNSEEN = -1;

/** @hime5 tactics-base.loop.empty */
const EMPTY: Tally = { count: NONE, total: NONE, worst: NONE };

const ticker = (pace: Pace): (() => Due) => {
  let seen = UNSEEN;
  let heard = UNSEEN;
  return () => {
    const time = pace.now();
    const tick = Math.floor(time * TICKS);
    const beat = Math.floor(time * BEATS);
    const stepped = tick !== seen;
    const moved = pace.lively() && beat !== heard;
    seen = tick;
    heard = beat;
    if (stepped) {
      pace.step(time, tick);
    }
    return { time, due: stepped || moved };
  };
};

/** @hime5 tactics-base.loop.meter */
type Meter = Readonly<{ time: (work: () => void) => void; flush: () => void }>;

const meter = (report: Pace["report"]): Meter => {
  let tally = EMPTY;
  return {
    time: (work): void => {
      const before = performance.now();
      work();
      const spent = performance.now() - before;
      tally = {
        count: tally.count + ONE,
        total: tally.total + spent,
        worst: Math.max(tally.worst, spent),
      };
    },
    flush: (): void => {
      if (tally.count > NONE) {
        report({
          event: "frames",
          count: tally.count,
          meanMillis: tally.total / tally.count,
          worstMillis: tally.worst,
        });
      }
      tally = EMPTY;
    },
  };
};

export const runLoop = (pace: Pace): Loop => {
  const due = ticker(pace);
  const gauge = meter(pace.report);
  let request = NONE;
  const frame = (): void => {
    const { time, due: late } = due();
    if (pace.stale.take() || late) {
      gauge.time(() => {
        pace.draw(time);
      });
    }
    request = requestAnimationFrame(frame);
  };
  const watch = (): void => {
    cancelAnimationFrame(request);
    gauge.flush();
    if (!document.hidden) {
      request = requestAnimationFrame(frame);
    }
  };
  document.addEventListener("visibilitychange", watch);
  watch();
  return {
    stop: (): void => {
      document.removeEventListener("visibilitychange", watch);
      cancelAnimationFrame(request);
      gauge.flush();
    },
  };
};
