import { ZERO } from "./consts.ts";

export class Vec {
  #x = ZERO;
  #y = ZERO;

  public get x(): number {
    return this.#x;
  }

  public get y(): number {
    return this.#y;
  }

  public readonly set = (x: number, y: number): this => {
    this.#x = x;
    this.#y = y;
    return this;
  };

  public readonly copy = (from: Vec): this => {
    this.#x = from.x;
    this.#y = from.y;
    return this;
  };
}

const read = (values: Float32Array, index: number): number => values[index] ?? ZERO;

const at = (values: readonly number[], index: number): number => values[index] ?? ZERO;

/** @hime5 utsushimi.vec.values */
export const Values = { read, at };
