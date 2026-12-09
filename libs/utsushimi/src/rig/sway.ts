import { Option, Record as Rec, pipe } from "effect";

import { ONE, ZERO } from "#/consts.ts";

import type { Head } from "./head.ts";
import { Spring } from "./spring.ts";
import type { Drive, SpringKind, Tuning } from "./spring.ts";

/** @hime5 utsushimi.sway.sway-kinds */
export const SWAY_KINDS = {
  bangs: { stiffness: 210, damping: 15, gain: 0.55, grav: 0.1, depth: 1, turn: 0.8, drag: 0.3 },
  side: { stiffness: 95, damping: 9, gain: 0.9, grav: 0.3, depth: 0.75, turn: 1.6, drag: 1 },
  back: { stiffness: 60, damping: 7, gain: 1, grav: 0.38, depth: -0.8, turn: 1.6, drag: 1 },
  tail: { stiffness: 48, damping: 5.5, gain: 1.4, grav: 0.5, depth: -0.9, turn: 1.6, drag: 1.2 },
  ahoge: { stiffness: 150, damping: 5, gain: 1.6, grav: 0.15, depth: 0.5, turn: 1.2, drag: 0.6 },
  ribbon: { stiffness: 130, damping: 10, gain: 0.7, grav: 0.2, depth: -0.6, turn: 1.2, drag: 0.6 },
} as const satisfies Readonly<Record<string, SpringKind>>;

export type SwayKind = keyof typeof SWAY_KINDS;

/** @hime5 utsushimi.sway.clump-kinds */
const CLUMP_KINDS = {
  bangs: {
    stiffness: 260,
    damping: 9.5,
    gain: 0.46,
    grav: 0.08,
    depth: 0.9,
    turn: 0.75,
    drag: 0.22,
    seed: 1.1,
  },
  side: {
    stiffness: 135,
    damping: 6.2,
    gain: 0.76,
    grav: 0.22,
    depth: 0.7,
    turn: 1.25,
    drag: 0.65,
    seed: 2.7,
  },
  back: {
    stiffness: 95,
    damping: 5.2,
    gain: 0.85,
    grav: 0.28,
    depth: -0.75,
    turn: 1.3,
    drag: 0.75,
    seed: 4.3,
  },
} as const satisfies Readonly<Record<string, SpringKind & { readonly seed: number }>>;

/** @hime5 utsushimi.sway.clump-kind */
type ClumpKind = SpringKind & { readonly seed: number };

/** @hime5 utsushimi.sway.clump-table */
const CLUMP_TABLE: Readonly<Record<string, ClumpKind>> = CLUMP_KINDS;

const clumpKind = (kind: SwayKind, clump: boolean): Option.Option<ClumpKind> =>
  pipe(
    Rec.get(CLUMP_TABLE, kind),
    Option.filter(() => clump),
  );

/** @hime5 utsushimi.sway.variation */
const VARIATION = {
  stiffnessRate: 2.4,
  stiffnessPhase: 0.5,
  dampingRate: 4.1,
  dampingPhase: 1.1,
  gainRate: 1.3,
  gainPhase: 2,
  seedRate: 1.9,
  stiffness: 0.16,
  damping: 0.16,
  gain: 0.14,
};

/** @hime5 utsushimi.sway.seed-range */
const SEED_RANGE = 10;

/** @hime5 utsushimi.sway.step-seconds */
const STEP_SECONDS = 0.008;

/** @hime5 utsushimi.sway.motion */
const MOTION = { yawReach: 150, rollReach: 420, pitchReach: 260, rollLift: 60 };

/** @hime5 utsushimi.sway.instance */
interface Instance {
  readonly spring: Spring;
  readonly seed: number;
  readonly shift: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly gain: number;
}

/** @hime5 utsushimi.sway.global */
export interface Global {
  readonly spring: Spring;
  readonly seed: number;
}

/** @hime5 utsushimi.rig.sway.motion */
export interface Motion {
  readonly headKick: number;
  readonly headLift: number;
  readonly yawSpeed: number;
  readonly roll: number;
}

const variationOf = (index: number): Omit<Instance, "spring" | "seed"> => ({
  stiffness: Math.sin(index * VARIATION.stiffnessRate + VARIATION.stiffnessPhase),
  damping: Math.sin(index * VARIATION.dampingRate + VARIATION.dampingPhase),
  gain: Math.sin(index * VARIATION.gainRate + VARIATION.gainPhase),
  shift: index * VARIATION.seedRate,
});

const instanceTuning = (instance: Instance, strand: number): Tuning => {
  const { kind } = instance.spring;
  return {
    stiffness: kind.stiffness * (ONE + VARIATION.stiffness * instance.stiffness * strand),
    damping: kind.damping * ONE * (ONE + VARIATION.damping * instance.damping * strand),
    gain: kind.gain * (ONE + VARIATION.gain * instance.gain * strand),
    seed: instance.seed + instance.shift * strand,
  };
};

export const speedOf = (previous: Option.Option<number>, now: number, dt: number): number =>
  Option.match(previous, { onNone: () => ZERO, onSome: (last) => (now - last) / dt });

export class Hair {
  public readonly globals: Readonly<Record<SwayKind, Global>>;
  readonly #instances: Instance[] = [];
  #lastX = Option.none<number>();
  #lastY = Option.none<number>();
  #lastYaw = Option.none<number>();
  #speedX = ZERO;
  #speedY = ZERO;

  public constructor(draw: () => number) {
    this.globals = pipe(
      SWAY_KINDS,
      Rec.map((kind): Global => ({
        spring: new Spring(kind, false),
        seed: draw() * SEED_RANGE,
      })),
    );
  }

  public get count(): number {
    return this.#instances.length;
  }

  public readonly add = (kind: SwayKind, clump: boolean): Spring => {
    const special = clumpKind(kind, clump);
    const spring = new Spring(
      Option.getOrElse(special, (): SpringKind => SWAY_KINDS[kind]),
      clump,
    );
    const seed = Option.match(special, {
      onNone: () => this.globals[kind].seed,
      onSome: (found) => found.seed,
    });
    this.#instances.push({ spring, seed, ...variationOf(this.#instances.length) });
    return spring;
  };

  public readonly motion = (head: Head, dt: number): Motion => {
    const { pose } = head;
    const x = pose.sinY * MOTION.yawReach + pose.offsetX - pose.sinR * MOTION.rollReach;
    const y = pose.offsetY + pose.sinP * MOTION.pitchReach + Math.abs(pose.sinR) * MOTION.rollLift;
    const yaw = pose.sinY * head.faceRadius;
    const speedX = speedOf(this.#lastX, x, dt);
    const speedY = speedOf(this.#lastY, y, dt);
    const yawSpeed = speedOf(this.#lastYaw, yaw, dt);
    const motion = {
      headKick: speedX - this.#speedX,
      headLift: speedY - this.#speedY,
      yawSpeed,
      roll: Math.atan2(pose.sinR, pose.cosR),
    };
    this.#remember({ x, y, yaw, speedX, speedY });
    return motion;
  };

  public readonly step = (drive: Drive, strand: number): void => {
    for (const global of Rec.values(this.globals)) {
      const { kind } = global.spring;
      global.spring.step(drive, {
        stiffness: kind.stiffness,
        damping: kind.damping,
        gain: kind.gain,
        seed: global.seed,
      });
    }
    for (const instance of this.#instances) {
      instance.spring.step(drive, instanceTuning(instance, strand));
    }
  };

  readonly #remember = (seen: {
    readonly x: number;
    readonly y: number;
    readonly yaw: number;
    readonly speedX: number;
    readonly speedY: number;
  }): void => {
    this.#lastX = Option.some(seen.x);
    this.#lastY = Option.some(seen.y);
    this.#lastYaw = Option.some(seen.yaw);
    this.#speedX = seen.speedX;
    this.#speedY = seen.speedY;
  };
}

export const stepsOf = (dt: number): { readonly steps: number; readonly step: number } => {
  const steps = Math.max(ONE, Math.ceil(dt / STEP_SECONDS));
  return { steps, step: dt / steps };
};
