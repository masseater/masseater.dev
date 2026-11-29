import { Option } from "effect";

import type { Knobs } from "#/shared/lib/knobs.ts";

import { Sliders } from "./sliders.ts";
import type { Slider, SliderSpec } from "./sliders.ts";

export type KnobSpecs<Key extends string> = readonly (readonly [Key, SliderSpec])[];

export class KnobBoard<Key extends string> {
  readonly #knobs: Knobs<Key>;
  readonly #save: () => void;
  readonly #handles = new Map<Key, Slider>();

  public constructor(knobs: Knobs<Key>, save: () => void) {
    this.#knobs = knobs;
    this.#save = save;
  }

  public readonly build = (root: HTMLElement, specs: KnobSpecs<Key>): readonly Slider[] => {
    const built: Slider[] = [];
    for (const [key, spec] of specs) {
      const handle = Sliders.slider(root, spec, {
        value: this.#knobs.values[key],
        change: (value) => {
          this.#knobs.set(key, value);
          this.#save();
        },
      });
      this.#handles.set(key, handle);
      built.push(handle);
    }
    return built;
  };

  public readonly resetTo = (keys: readonly Key[], valueOf: (key: Key) => number): void => {
    for (const key of keys) {
      this.#knobs.set(key, valueOf(key));
      for (const handle of Option.toArray(Option.fromNullishOr(this.#handles.get(key)))) {
        handle.put(valueOf(key));
      }
    }
    this.#save();
  };

  public readonly reset = (keys: readonly Key[]): void => {
    this.resetTo(keys, (key) => this.#knobs.defaults[key]);
  };
}
