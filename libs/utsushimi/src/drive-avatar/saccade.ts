import { HALF, ZERO } from "#/consts.ts";

/** @hime5 utsushimi.saccade.draw */
export type Draw = () => number;

/** @hime5 utsushimi.saccade.saccade */
const SACCADE = {
  first: 2000,
  across: 0.35,
  down: 0.2,
  waitFrom: 1200,
  waitTo: 4000,
};

export class Saccade {
  readonly #draw: Draw;
  #next = SACCADE.first;
  #x = ZERO;
  #y = ZERO;

  public constructor(draw: Draw) {
    this.#draw = draw;
  }

  public get x(): number {
    return this.#x;
  }

  public get y(): number {
    return this.#y;
  }

  public readonly look = (time: number): void => {
    if (time > this.#next) {
      this.#x = (this.#draw() - HALF) * SACCADE.across;
      this.#y = (this.#draw() - HALF) * SACCADE.down;
      this.#next = time + SACCADE.waitFrom + this.#draw() * (SACCADE.waitTo - SACCADE.waitFrom);
    }
  };
}
