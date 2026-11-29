import type { BaseEvent } from "./brief.ts";

export type Loop = Readonly<{ invalidate: () => void; stop: () => void }>;

export type Pace = Readonly<{
  now: () => number;
  step: (time: number, tick: number) => void;
  draw: (time: number) => void;
  report: (event: BaseEvent) => void;
}>;

type Tally = Readonly<{ count: number; total: number; worst: number }>;

type Due = Readonly<{ time: number; stepped: boolean }>;

const TICKS = 10;
const SECOND = 1000;
const NONE = 0;
const ONE = 1;
const UNSEEN = -1;
const EMPTY: Tally = { count: NONE, total: NONE, worst: NONE };

const ticker = (pace: Pace): (() => Due) => {
  const start = pace.now();
  let seen = UNSEEN;
  return () => {
    const time = (pace.now() - start) / SECOND;
    const tick = Math.floor(time * TICKS);
    const stepped = tick !== seen;
    if (stepped) {
      seen = tick;
      pace.step(time, tick);
    }
    return { time, stepped };
  };
};

type Meter = Readonly<{ time: (work: () => void) => void; flush: () => void }>;

const meter = (report: Pace["report"]): Meter => {
  let tally = EMPTY;
  return {
    time: (work) => {
      const before = performance.now();
      work();
      const spent = performance.now() - before;
      tally = {
        count: tally.count + ONE,
        total: tally.total + spent,
        worst: Math.max(tally.worst, spent),
      };
    },
    flush: () => {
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
  let stale = true;
  let request = NONE;
  const frame = (): void => {
    const { time, stepped } = due();
    if (stepped || stale) {
      stale = false;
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
    invalidate: () => {
      stale = true;
    },
    stop: () => {
      document.removeEventListener("visibilitychange", watch);
      cancelAnimationFrame(request);
      gauge.flush();
    },
  };
};
