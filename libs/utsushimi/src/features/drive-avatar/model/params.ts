import { Option, Record as Rec } from "effect";

import { PARAM_TABLE } from "#/entities/rig/index.ts";
import type { ParamKey, Params } from "#/entities/rig/index.ts";
import { ONE } from "#/shared/lib/consts.ts";
import { Num } from "#/shared/lib/num.ts";

import { GAZE_SPRINGS, GazeSpring } from "./gaze.ts";

const clampTo = (key: ParamKey, value: number): number =>
  Num.clamp(value, PARAM_TABLE[key].min, PARAM_TABLE[key].max);

type GazeKey = keyof typeof GAZE_SPRINGS;

const isGaze = (key: ParamKey): key is GazeKey => key === "gazeX" || key === "gazeY";

export class ParamState {
  public readonly defaults: Readonly<Params>;
  readonly #target: Params;
  readonly #current: Params;
  readonly #springs: Readonly<Record<GazeKey, GazeSpring>> = {
    gazeX: new GazeSpring(GAZE_SPRINGS.gazeX),
    gazeY: new GazeSpring(GAZE_SPRINGS.gazeY),
  };

  public constructor(defaults: Readonly<Params>) {
    this.defaults = defaults;
    this.#target = { ...defaults };
    this.#current = { ...defaults };
  }

  public get current(): Readonly<Params> {
    return this.#current;
  }

  public readonly targetOf = (key: ParamKey): number => this.#target[key];

  public readonly aim = (key: ParamKey, value: number): void => {
    this.#target[key] = value;
  };

  public readonly place = (key: ParamKey, value: number): void => {
    const placed = clampTo(key, value);
    this.#target[key] = placed;
    this.#current[key] = placed;
  };

  public readonly placeAll = (overrides: Readonly<Record<string, number>>): boolean => {
    let placed = false;
    for (const key of Rec.keys(PARAM_TABLE)) {
      const value = Rec.get(overrides, key);
      if (Option.isSome(value)) {
        this.place(key, value.value);
        placed = true;
      }
    }
    return placed;
  };

  public readonly rest = (key: ParamKey): void => {
    this.#target[key] = this.defaults[key];
  };

  public readonly step = (dt: number, bounce: number): void => {
    for (const key of Rec.keys(PARAM_TABLE)) {
      this.#current[key] = this.#next(key, { dt, bounce });
    }
  };

  readonly #next = (
    key: ParamKey,
    at: { readonly dt: number; readonly bounce: number },
  ): number => {
    const target = this.#target[key];
    const current = this.#current[key];
    if (isGaze(key)) {
      return this.#springs[key].step({ target, current, dt: at.dt, bounce: at.bounce });
    }
    return current + (target - current) * (ONE - Math.exp(-at.dt * PARAM_TABLE[key].rate));
  };
}
