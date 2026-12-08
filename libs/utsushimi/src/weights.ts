import { ZERO } from "./consts.ts";

export class Weights {
  readonly #map = new Map<string, number>();

  public readonly get = (name: string): number => this.#map.get(name) ?? ZERO;

  public readonly set = (name: string, weight: number): void => {
    this.#map.set(name, weight);
  };

  public readonly bump = (name: string, by: number): void => {
    this.#map.set(name, this.get(name) + by);
  };

  public readonly scaleAll = (by: number): void => {
    for (const [name, weight] of this.#map) {
      this.#map.set(name, weight * by);
    }
  };

  public readonly resetAll = (): void => {
    for (const name of this.#map.keys()) {
      this.#map.set(name, ZERO);
    }
  };

  public readonly entries = (): IterableIterator<[string, number]> => this.#map.entries();
}
