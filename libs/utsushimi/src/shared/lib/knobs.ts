import { Struct } from "effect";

export class Knobs<Key extends string> {
  readonly #values: Record<Key, number>;
  readonly #defaults: Readonly<Record<Key, number>>;

  public constructor(defaults: Readonly<Record<Key, number>>) {
    this.#defaults = defaults;
    this.#values = { ...defaults };
  }

  public get values(): Readonly<Record<Key, number>> {
    return this.#values;
  }

  public get defaults(): Readonly<Record<Key, number>> {
    return this.#defaults;
  }

  public readonly read = (key: Key): number =>
    Struct.get<Record<Key, number>, Key>(key)(this.#values);

  public readonly base = (key: Key): number =>
    Struct.get<Readonly<Record<Key, number>>, Key>(key)(this.#defaults);

  public readonly set = (key: Key, value: number): void => {
    Object.assign(this.#values, { [key]: value });
  };
}
