import { ONE, TWO, ZERO } from "#/consts.ts";
import { Values } from "#/vec.ts";

import type { MouthQuad, Outline } from "./mouth-quad.ts";

/** @hime5 utsushimi.mouth-shape.tiny */
const TINY = 1e-4;

/** @hime5 utsushimi.mouth-shape.offset-rate */
const OFFSET_RATE = 0.12;

const { read } = Values;

/** @hime5 utsushimi.mouth-shape.shape-mod */
export interface ShapeMod {
  readonly open: number;
  readonly width: number;
  readonly offset: number;
}

/** @hime5 utsushimi.mouth-shape.sums */
export interface Sums {
  readonly open: number;
  readonly line: number;
}

/** @hime5 utsushimi.mouth-shape.neutral-mod */
export const NEUTRAL_MOD: ShapeMod = { open: ONE, width: ONE, offset: ZERO };

const neutral = (mod: ShapeMod): boolean =>
  Math.abs(mod.width - ONE) <= TINY &&
  Math.abs(mod.open - ONE) <= TINY &&
  Math.abs(mod.offset) <= TINY;

const sumOf = (
  quads: readonly MouthQuad[],
  weightOf: (name: string) => number,
  open: boolean,
): number => {
  let sum = ZERO;
  for (const quad of quads) {
    const weight = weightOf(quad.name);
    if (weight >= TINY) {
      sum += Number(quad.open === open) * weight;
    }
  }
  return sum;
};

export class MouthShape implements Outline {
  public readonly upper: Float32Array;
  public readonly lower: Float32Array;
  #left = ZERO;
  #right = ZERO;

  public constructor(count: number) {
    this.upper = new Float32Array(count);
    this.lower = new Float32Array(count);
  }

  public get left(): number {
    return this.#left;
  }

  public get right(): number {
    return this.#right;
  }

  public readonly blend = (
    quads: readonly MouthQuad[],
    weightOf: (name: string) => number,
  ): Sums => {
    this.#left = ZERO;
    this.#right = ZERO;
    this.upper.fill(ZERO);
    this.lower.fill(ZERO);
    for (const quad of quads) {
      const weight = weightOf(quad.name);
      if (weight >= TINY) {
        this.#add(quad.outline, weight);
      }
    }
    return { open: sumOf(quads, weightOf, true), line: sumOf(quads, weightOf, false) };
  };

  public readonly modulate = (mod: ShapeMod, closed: Outline): void => {
    if (neutral(mod)) {
      return;
    }
    const center = (this.#left + this.#right) / TWO;
    const lift = mod.offset * OFFSET_RATE * (this.#right - this.#left);
    this.#left = center + (this.#left - center) * mod.width;
    this.#right = center + (this.#right - center) * mod.width;
    for (let index = ZERO; index < this.upper.length; index += ONE) {
      const middle = (read(closed.upper, index) + read(closed.lower, index)) / TWO;
      this.upper[index] = middle + (read(this.upper, index) - middle) * mod.open + lift;
      this.lower[index] = middle + (read(this.lower, index) - middle) * mod.open + lift;
    }
  };

  readonly #add = (outline: Outline, weight: number): void => {
    this.#left += weight * outline.left;
    this.#right += weight * outline.right;
    for (let index = ZERO; index < this.upper.length; index += ONE) {
      this.upper[index] = read(this.upper, index) + weight * read(outline.upper, index);
      this.lower[index] = read(this.lower, index) + weight * read(outline.lower, index);
    }
  };
}

/** @hime5 utsushimi.mouth-shape.weighing */
export interface Weighing {
  readonly weightOf: (name: string) => number;
  readonly mods: ReadonlyMap<string, ShapeMod>;
}

const weightedSum = (
  names: readonly string[],
  parts: Weighing,
  pick: (mod: ShapeMod) => number,
): number => {
  let sum = ZERO;
  for (const name of names) {
    const weight = parts.weightOf(name);
    if (weight >= TINY) {
      sum += weight * pick(parts.mods.get(name) ?? NEUTRAL_MOD);
    }
  }
  return sum;
};

const modOf = (names: readonly string[], parts: Weighing): ShapeMod => {
  const width = weightedSum(names, parts, (mod) => mod.width);
  const open = weightedSum(names, parts, (mod) => mod.open);
  const offset = weightedSum(names, parts, (mod) => mod.offset);
  const total = weightedSum(names, parts, () => ONE);
  if (total > ZERO) {
    return { width: width / total, open: open / total, offset: offset / total };
  }
  return { width, open, offset };
};

/** @hime5 utsushimi.mouth-shape.mouth-mods */
export const MouthMods = { of: modOf };
