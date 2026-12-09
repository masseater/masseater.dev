import { Option } from "effect";

import { ZERO } from "#/consts.ts";

import type { BodyState } from "./head.ts";
import { Phys, PhysKinds } from "./phys.ts";
import type { PhysDrive } from "./phys.ts";
import type { Layer, PhysicsSpec } from "./spec.ts";
import { stepsOf } from "./sway.ts";
import type { Motion } from "./sway.ts";

/** @hime5 utsushimi.physics.pulse-rate */
const PULSE_RATE = 0.0023;

/** @hime5 utsushimi.physics.breath-lift */
const BREATH_LIFT = 7;

/** @hime5 utsushimi.physics.chain-max */
const CHAIN_MAX = 4;

const speedOf = (previous: Option.Option<number>, now: number, dt: number): number =>
  Option.match(previous, { onNone: () => ZERO, onSome: (last) => (now - last) / dt });

/** @hime5 utsushimi.physics.phys-input */
export interface PhysInput {
  readonly dt: number;
  readonly motion: Motion;
  readonly time: number;
  readonly idle: boolean;
  readonly expression: string;
  readonly sway: number;
}

export class Physics {
  readonly #list: Phys[] = [];
  readonly #byId = new Map<string, Phys>();
  readonly #byLayer = new Map<string, Phys>();
  #pulse = ZERO;
  #lastX = Option.none<number>();
  #lastY = Option.none<number>();
  #speedX = ZERO;
  #speedY = ZERO;

  public constructor(specs: readonly PhysicsSpec[], byName: ReadonlyMap<string, Layer>) {
    for (const spec of specs) {
      this.#add(spec, byName);
    }
  }

  public get list(): readonly Phys[] {
    return this.#list;
  }

  public get pulse(): number {
    return this.#pulse;
  }

  public readonly of = (layer: string): Option.Option<Phys> =>
    Option.fromNullishOr(this.#byLayer.get(layer));

  public readonly chainOf = (phys: Phys): readonly Phys[] => {
    const chain = [phys];
    let parent = this.#parentOf(phys);
    while (Option.isSome(parent) && chain.length < CHAIN_MAX) {
      chain.push(parent.value);
      parent = this.#parentOf(parent.value);
    }
    return chain;
  };

  public readonly step = (input: PhysInput, body: Readonly<BodyState>): void => {
    if (this.#list.length === ZERO) {
      return;
    }
    const kicks = this.#bodyKicks(input.dt, body);
    this.#pulse = Number(input.idle) * Math.sin(input.time * PULSE_RATE);
    const drive: PhysDrive = {
      ...input,
      ...stepsOf(input.dt),
      ...kicks,
      kick: input.motion.headKick,
      lift: input.motion.headLift,
      roll: input.motion.roll,
      bodyRoll: body.roll,
    };
    for (const phys of this.#list) {
      phys.step(drive);
    }
  };

  readonly #parentOf = (phys: Phys): Option.Option<Phys> =>
    Option.flatMap(Option.fromNullishOr(phys.spec.parent), (id) =>
      Option.fromNullishOr(this.#byId.get(id)),
    );

  readonly #add = (spec: PhysicsSpec, byName: ReadonlyMap<string, Layer>): void => {
    const base = Option.flatMap(Option.fromNullishOr(spec.layers[ZERO]), (name) =>
      Option.fromNullishOr(byName.get(name)),
    );
    const kind = PhysKinds.of(spec);
    if (Option.isNone(base) || Option.isNone(kind)) {
      return;
    }
    const phys = new Phys(spec, { base: base.value, kind: kind.value, index: this.#list.length });
    this.#list.push(phys);
    this.#byId.set(spec.id, phys);
    for (const name of spec.layers) {
      this.#byLayer.set(name, phys);
    }
  };

  readonly #bodyKicks = (
    dt: number,
    body: Readonly<BodyState>,
  ): { readonly bodyKick: number; readonly bodyLift: number } => {
    const x = body.sway;
    const speedX = speedOf(this.#lastX, x, dt);
    const y = -body.breath * BREATH_LIFT;
    const speedY = speedOf(this.#lastY, y, dt);
    const kicks = { bodyKick: speedX - this.#speedX, bodyLift: speedY - this.#speedY };
    this.#lastX = Option.some(x);
    this.#lastY = Option.some(y);
    this.#speedX = speedX;
    this.#speedY = speedY;
    return kicks;
  };
}
