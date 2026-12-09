import { Option, Record as Rec, pipe } from "effect";

import { Branch } from "#/branch.ts";
import { DEGREE, HALF, ONE, TWO, ZERO } from "#/consts.ts";
import { Knobs } from "#/knobs.ts";
import { Num } from "#/num.ts";

import type { PhysShape } from "./shift.ts";
import type { FrameSpec, Layer, PhysicsSpec } from "./spec.ts";

/** @hime5 utsushimi.phys.phys-kind */
export interface PhysKind {
  readonly stiffness: number;
  readonly damping: number;
  readonly gain: number;
  readonly grav: number;
  readonly tip: number;
  readonly squash: number;
  readonly pulse: number;
  readonly max: number;
}

/** @hime5 utsushimi.rig.phys.phys-kinds */
const PHYS_KINDS: Readonly<Record<string, PhysKind>> = {
  jelly: { stiffness: 120, damping: 6, gain: 1, grav: 0, tip: 1.6, squash: 1, pulse: 0, max: 0.35 },
  cloth: {
    stiffness: 110,
    damping: 8,
    gain: 1,
    grav: 0.3,
    tip: 1.7,
    squash: 1,
    pulse: 0,
    max: 0.5,
  },
  pendulum: {
    stiffness: 75,
    damping: 3.2,
    gain: 1,
    grav: 1,
    tip: 1.3,
    squash: 0,
    pulse: 0,
    max: 1,
  },
  rigid: { stiffness: 160, damping: 9, gain: 0.5, grav: 0, tip: 1, squash: 0, pulse: 0, max: 0.08 },
  sprout: {
    stiffness: 90,
    damping: 6.6,
    gain: 1.3,
    grav: 0.15,
    tip: 1.25,
    squash: 2.5,
    pulse: 0,
    max: 0.32,
  },
};

/** @hime5 utsushimi.rig.phys.phys */
const PHYS = {
  minSize: 8,
  reach: 0.9,
  seedRate: 1.7,
  kick: 550,
  lift: 1100,
  kickLift: 9000,
  wobble: 0.004,
  wobbleRate: 0.0013,
  tipMax: 1.6,
  bounceMax: 0.09,
  bounce: 1.3,
};

/** @hime5 utsushimi.rig.phys.tip */
const TIP = {
  sprout: { stiffness: 1.8, damping: 1.3, bounceDamping: 1.2 },
  other: { stiffness: 0.55, damping: 0.45, bounceDamping: 0.5 },
};

/** @hime5 utsushimi.rig.phys.cell */
const CELL = { swing: 14, cloth: 24, other: 40 };

/** @hime5 utsushimi.rig.phys.default-pivot */
const DEFAULT_PIVOT: readonly [number, number] = [HALF, ZERO];

/** @hime5 utsushimi.phys.phys-drive */
export interface PhysDrive {
  readonly dt: number;
  readonly steps: number;
  readonly step: number;
  readonly kick: number;
  readonly lift: number;
  readonly roll: number;
  readonly bodyKick: number;
  readonly bodyLift: number;
  readonly bodyRoll: number;
  readonly time: number;
  readonly idle: boolean;
  readonly expression: string;
  readonly sway: number;
}

/** @hime5 utsushimi.phys.phys-knob */
export type PhysKnob = "gain" | "stiffness" | "damping" | "taste";

const kindOf = (spec: PhysicsSpec): Option.Option<PhysKind> =>
  pipe(
    PHYS_KINDS,
    Rec.get(spec.type),
    Option.map((kind): PhysKind =>
      pipe(
        kind,
        Rec.map((value, key) => spec[key] ?? value),
      ),
    ),
  );

const swings = (type: string): boolean => type === "pendulum" || type === "sprout";

const typeCell = (spec: PhysicsSpec): number => {
  if (swings(spec.type)) {
    return CELL.swing;
  }
  if (spec.type === "cloth") {
    return CELL.cloth;
  }
  return CELL.other;
};

const cellOf = (spec: PhysicsSpec): number =>
  pipe(
    Option.fromNullishOr(spec.cell),
    Option.filter((cell) => cell !== ZERO),
    Option.getOrElse(() => typeCell(spec)),
  );

const rollSign = (type: string): number => {
  if (swings(type)) {
    return -ONE;
  }
  return ONE;
};

/** @hime5 utsushimi.phys.place */
interface Place {
  readonly px: number;
  readonly py: number;
  readonly len: number;
  readonly up: number;
  readonly hw: number;
  readonly rad: number;
}

const placeOf = (spec: PhysicsSpec, base: Layer): Place => {
  const [pivotX, pivotY] = spec.pivot ?? DEFAULT_PIVOT;
  const px = base.left + pivotX * base.width;
  const py = base.top + pivotY * base.height;
  const up = Math.max(PHYS.minSize, py - base.top);
  return {
    px,
    py,
    len: Math.max(PHYS.minSize, (spec.len ?? ONE - pivotY) * base.height),
    up,
    hw: Math.max(PHYS.minSize, base.width / TWO),
    rad: Math.max(up, PHYS.reach * Math.max(px - base.left, base.left + base.width - px)),
  };
};

/** @hime5 utsushimi.rig.phys.phys-kinds-functions */
export const PhysKinds = { of: kindOf };

export class Phys implements PhysShape {
  public readonly spec: PhysicsSpec;
  public readonly type: string;
  public readonly cell: number;
  public readonly px: number;
  public readonly py: number;
  public readonly len: number;
  public readonly up: number;
  public readonly hw: number;
  public readonly rad: number;
  public readonly tip: number;
  public readonly squash: number;
  public readonly pulse: number;
  public readonly tuning: Knobs<PhysKnob>;
  readonly #kind: PhysKind;
  readonly #seed: number;
  #phi = ZERO;
  #speed = ZERO;
  #phi2 = ZERO;
  #speed2 = ZERO;
  #by = ZERO;
  #bySpeed = ZERO;

  public constructor(
    spec: PhysicsSpec,
    parts: { readonly base: Layer; readonly kind: PhysKind; readonly index: number },
  ) {
    const place = placeOf(spec, parts.base);
    this.spec = spec;
    this.type = spec.type;
    this.cell = cellOf(spec);
    ({ px: this.px, py: this.py, len: this.len, up: this.up, hw: this.hw, rad: this.rad } = place);
    this.#kind = parts.kind;
    this.tuning = new Knobs<PhysKnob>({
      gain: parts.kind.gain,
      stiffness: parts.kind.stiffness,
      damping: parts.kind.damping,
      taste: ONE,
    });
    ({ tip: this.tip, squash: this.squash, pulse: this.pulse } = parts.kind);
    this.#seed = parts.index * PHYS.seedRate;
  }

  public get phi(): number {
    return this.#phi;
  }

  public get phi2(): number {
    return this.#phi2;
  }

  public get by(): number {
    return this.#by;
  }

  public get frame(): Option.Option<FrameSpec> {
    return Option.fromNullishOr(this.spec.frame);
  }

  public readonly step = (drive: PhysDrive): void => {
    const { kick, lift, roll } = this.#forcesOf(drive);
    const turn = this.#turnOf(drive.expression);
    const rest = this.#restOf(drive, { roll, turn });
    const { values } = this.tuning;
    const gain = values.gain * drive.sway * values.taste;
    this.#speed -= (kick * gain) / PHYS.kick;
    this.#bySpeed -= (lift * gain) / PHYS.lift + (Math.abs(kick) * gain) / PHYS.kickLift;
    for (let index = ZERO; index < drive.steps; index += ONE) {
      this.#integrate(drive.step, rest);
    }
    this.#settle(turn);
  };

  readonly #forcesOf = (
    drive: PhysDrive,
  ): { readonly kick: number; readonly lift: number; readonly roll: number } => {
    if (this.spec.attach === "body") {
      return { kick: drive.bodyKick, lift: drive.bodyLift, roll: drive.bodyRoll };
    }
    return { kick: drive.kick, lift: drive.lift, roll: drive.roll };
  };

  readonly #turnOf = (expression: string): number =>
    pipe(
      Option.fromNullishOr(this.spec.expr),
      Option.flatMap(Rec.get(expression)),
      Option.getOrElse(() => ZERO),
    ) * DEGREE;

  readonly #restOf = (
    drive: PhysDrive,
    at: { readonly roll: number; readonly turn: number },
  ): number =>
    -at.roll * this.#kind.grav * rollSign(this.type) +
    PHYS.wobble * Math.sin(drive.time * PHYS.wobbleRate + this.#seed) * Number(drive.idle) +
    at.turn;

  readonly #integrate = (step: number, rest: number): void => {
    const { stiffness, damping } = this.tuning.values;
    const { tip } = this.#kind;
    const tipKind = Branch.pick(this.type === "sprout", TIP.sprout, TIP.other);
    this.#speed += (-stiffness * (this.#phi - rest) - damping * this.#speed) * step;
    this.#phi += this.#speed * step;
    this.#speed2 +=
      (-stiffness * tipKind.stiffness * (this.#phi2 - (rest + (this.#phi - rest) * tip)) -
        damping * tipKind.damping * this.#speed2) *
      step;
    this.#phi2 += this.#speed2 * step;
    this.#bySpeed +=
      (-stiffness * PHYS.bounce * this.#by - damping * tipKind.bounceDamping * this.#bySpeed) *
      step;
    this.#by += this.#bySpeed * step;
  };

  readonly #settle = (turn: number): void => {
    const { max } = this.#kind;
    this.#phi = Num.clamp(this.#phi, turn - max, turn + max);
    this.#phi2 = Num.clamp(this.#phi2, turn - max * PHYS.tipMax, turn + max * PHYS.tipMax);
    this.#by = Num.clamp(this.#by, -PHYS.bounceMax, PHYS.bounceMax);
    if (this.spec.stiff === true) {
      this.#phi2 = this.#phi;
      this.#speed2 = this.#speed;
    }
  };
}
