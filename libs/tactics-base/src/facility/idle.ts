import { Array as Arr, Option, pipe } from "effect";
import { MathUtils, Object3D } from "three";

import { hash } from "#/hash.ts";

import type { FacilityKind, Plant } from "./plant.ts";

/** @hime5 tactics-base.idle.alert */
export type Alert = "idle" | "watched" | "busy";

/** @hime5 tactics-base.idle.beat */
export type Beat = Readonly<{ time: number; tick: number; alert: Alert }>;

/** @hime5 tactics-base.idle.idle */
export type Idle = (beat: Beat) => void;

/** @hime5 tactics-base.idle.door */
const DOOR = {
  travel: 1.42,
  open: { idle: 0.55, watched: 0.8, busy: 1 },
  pace: 0.09,
} as const;

/** @hime5 tactics-base.idle.walk */
const WALK = {
  rate: 8,
  loop: 40,
  floor: 0,
  marks: [
    { at: 0, x: 2.475, depth: 1.205 },
    { at: 16, x: 2.475, depth: 1.205 },
    { at: 17.2, x: 2.905, depth: 1.205 },
    { at: 18.4, x: 2.905, depth: 0.7 },
    { at: 26, x: 2.905, depth: 0.7 },
    { at: 27.4, x: 2.905, depth: 0.195 },
    { at: 29.8, x: 2.045, depth: 0.195 },
    { at: 32.6, x: 2.045, depth: 1.205 },
    { at: 33.8, x: 2.475, depth: 1.205 },
    { at: 40, x: 2.475, depth: 1.205 },
  ],
} as const;

/** @hime5 tactics-base.idle.beacon */
const BEACON = {
  idle: { period: 16, lit: 5 },
  watched: { period: 4, lit: 2 },
  busy: { period: 4, lit: 2 },
} as const;

/** @hime5 tactics-base.idle.spin */
const SPIN = { idle: 0.07, watched: 0.2, busy: 0.35, turn: 6.2832 } as const;

/** @hime5 tactics-base.idle.spray */
const SPRAY = {
  rate: { idle: 1.2, watched: 2.4, busy: 2.4 },
  beats: 2,
  out: 0.35,
  back: -0.1,
} as const;

/** @hime5 tactics-base.idle.bars */
const BARS = {
  hold: { idle: 2, watched: 1, busy: 1 },
  levels: { idle: 4, watched: 5, busy: 5 },
  swap: { idle: 5, watched: 2, busy: 2 },
  count: 9,
  salt: 7,
  shift: 3,
  unit: 0.3,
  base: 1,
  pair: 2,
} as const;

/** @hime5 tactics-base.idle.jib */
const JIB = {
  rate: 0.22,
  phase: 1,
  grain: 10,
  sweep: 1.1,
  lean: { idle: 0, watched: 0, busy: 0.25 },
  amber: { period: 10, lit: 5 },
} as const;

/** @hime5 tactics-base.idle.even */
const EVEN = 0;

/** @hime5 tactics-base.idle.once */
const ONCE = 1;

const strides = (pace: number): ((tick: number) => number) => {
  let last = Option.none<number>();
  return (tick) => {
    const steps = pipe(
      last,
      Option.map((seen) => Math.max(tick - seen, EVEN)),
      Option.getOrElse(() => ONCE),
    );
    last = Option.some(tick);
    return steps * pace;
  };
};

const partOf = (plant: Plant, name: string): Object3D =>
  Option.getOrElse(Option.fromNullishOr(plant.parts.get(name)), () => new Object3D());

const blink = (tick: number, { period, lit }: Readonly<{ period: number; lit: number }>): boolean =>
  tick % period < lit;

const walkAt = (time: number): Readonly<{ x: number; depth: number }> => {
  const moment = (Math.floor(time * WALK.rate) / WALK.rate) % WALK.loop;
  const next = pipe(
    WALK.marks,
    Arr.findFirstIndex((mark) => mark.at > moment),
    Option.getOrElse(() => WALK.marks.length - BARS.base),
  );
  const from = WALK.marks[Math.max(next - BARS.base, EVEN)] ?? WALK.marks[EVEN];
  const to = WALK.marks[next] ?? from;
  const along = MathUtils.inverseLerp(from.at, to.at, moment);
  return {
    x: MathUtils.lerp(from.x, to.x, along),
    depth: MathUtils.lerp(from.depth, to.depth, along),
  };
};

const hangar = (plant: Plant, pace: number): Idle => {
  const left = partOf(plant, "doorLeft");
  const right = partOf(plant, "doorRight");
  const man = partOf(plant, "man");
  const stride = strides(pace);
  let open: number = DOOR.open.idle;
  return ({ time, tick, alert }) => {
    const most = DOOR.pace * stride(tick);
    open += MathUtils.clamp(DOOR.open[alert] - open, -most, most);
    left.position.x = -DOOR.travel * open;
    right.position.x = DOOR.travel * open;
    const { x, depth } = walkAt(time);
    man.position.set(x, WALK.floor, depth);
  };
};

const comms = (plant: Plant): Idle => {
  const beacon = partOf(plant, "beacon");
  return ({ tick, alert }) => {
    beacon.visible = blink(tick, BEACON[alert]);
  };
};

const radar = (plant: Plant, pace: number): Idle => {
  const dish = partOf(plant, "dish");
  const stride = strides(pace);
  return ({ tick, alert }) => {
    dish.rotation.y = (dish.rotation.y + SPIN[alert] * stride(tick)) % SPIN.turn;
  };
};

const sprayAt = (time: number, alert: Alert): number => {
  if (Math.floor(time * SPRAY.rate[alert]) % SPRAY.beats === EVEN) {
    return SPRAY.back;
  }
  return SPRAY.out;
};

const paint = (plant: Plant): Idle => {
  const arm = partOf(plant, "arm");
  return ({ time, alert }) => {
    arm.rotation.y = sprayAt(time, alert);
  };
};

const stage = (plant: Plant): Idle => {
  const bars = pipe(
    Arr.range(EVEN, BARS.count - BARS.base),
    Arr.map((index) => partOf(plant, `bar${index}`)),
  );
  const first = partOf(plant, "spotA");
  const second = partOf(plant, "spotB");
  return ({ tick, alert }) => {
    const frame = Math.floor(tick / BARS.hold[alert]);
    for (const [index, bar] of bars.entries()) {
      const level = Math.floor(hash(frame, index * BARS.salt + BARS.shift) * BARS.levels[alert]);
      bar.scale.y = (BARS.base + level) * BARS.unit;
    }
    first.visible = Math.floor(tick / BARS.swap[alert]) % BARS.pair === EVEN;
    second.visible = !first.visible;
  };
};

const site = (plant: Plant): Idle => {
  const jib = partOf(plant, "jib");
  const amber = partOf(plant, "amber");
  return ({ time, tick, alert }) => {
    const swing = Math.round(Math.sin(time * JIB.rate + JIB.phase) * JIB.grain) / JIB.grain;
    jib.rotation.y = swing * JIB.sweep + JIB.lean[alert];
    amber.visible = blink(tick, JIB.amber);
  };
};

/** @hime5 tactics-base.idle.idles */
const IDLES: Readonly<Record<FacilityKind, (plant: Plant, pace: number) => Idle>> = {
  hangar,
  comms,
  radar,
  paint,
  stage,
  site,
};

export const idleOf = (plant: Plant, pace: number): Idle => IDLES[plant.kind](plant, pace);
