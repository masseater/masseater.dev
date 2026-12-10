import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { Branch } from "#/branch.ts";
import { ONE, TAU, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import type { ExpressionSpec } from "#/rig/index.ts";

import { EX_KEYS, NEUTRAL } from "./expressions.ts";
import type { ExKey, ExpressionTable } from "./expressions.ts";

/** @hime5 utsushimi.drive-avatar.expression.dynamics */
interface Dynamics {
  readonly delay: number;
  readonly rate: number;
  readonly damping: number;
}

/** @hime5 utsushimi.expression.dynamics */
const DYNAMICS: Readonly<Partial<Record<ExKey, Dynamics>>> = {
  eyeSmile: { delay: 0, rate: 5, damping: 0.9 },
  browShow: { delay: 0, rate: 5, damping: 1 },
  mouthOpen: { delay: 0.06, rate: 4, damping: 0.8 },
  browY: { delay: 0.035, rate: 4.2, damping: 0.5 },
  browAngle: { delay: 0.035, rate: 4.2, damping: 0.55 },
  mouthForm: { delay: 0.09, rate: 3.6, damping: 0.5 },
};

/** @hime5 utsushimi.expression.fallback */
const FALLBACK: Dynamics = { delay: 0.06, rate: 4, damping: 0.8 };

/** @hime5 utsushimi.expression.expression */
const EXPRESSION = {
  never: -1e9,
  millis: 1000,
  substep: 0.008,
  follow: 11,
  eyeFollow: 22,
  hideFollow: 40,
  hideFor: 0.075,
  overLive: 0.6,
};

/** @hime5 utsushimi.expression.iris-diff */
const IRIS_DIFF = /ハート|しいたけ|ぐるぐる|闇|黒/u;

/** @hime5 utsushimi.expression.ex-values */
export type ExValues = Record<ExKey, number> & {
  eyeMul: number;
  mouthWidth: number;
  eyeMulR: number;
  eyeMulL: number;
};

const zeroes = (): Record<ExKey, number> =>
  pipe(
    EX_KEYS,
    Arr.map((key) => [key, ZERO] as const),
    Rec.fromEntries,
  );

const restValues = (): ExValues => ({
  eyeMul: ONE,
  mouthWidth: ONE,
  eyeMulR: ONE,
  eyeMulL: ONE,
  ...zeroes(),
});

const amountOf = (spec: ExpressionSpec, key: ExKey): number => spec[key] ?? ZERO;

const irisSet = (spec: ExpressionSpec): string =>
  pipe(
    spec.diffs ?? [],
    Arr.filter((name) => IRIS_DIFF.test(name)),
    Arr.join(","),
  );

const dampingOf = (dynamics: Dynamics, live: number): number => {
  if (live <= ONE) {
    return Num.lerp(ONE, dynamics.damping, live);
  }
  return Num.lerp(dynamics.damping, dynamics.damping * EXPRESSION.overLive, live - ONE);
};

const followOf = (dt: number, rate: number): number => ONE - Math.exp(-dt * rate);

/** @hime5 utsushimi.expression.diff-weighing */
export interface DiffWeighing {
  readonly dt: number;
  readonly hide: boolean;
  readonly elapsed: number;
}

/** @hime5 utsushimi.expression.scale */
type Scale = "eyeMul" | "eyeMulR" | "eyeMulL" | "mouthWidth";

const scaleOf = (spec: ExpressionSpec, key: Scale): number => spec[key] ?? ONE;

export class Expression {
  readonly #table: ExpressionTable;
  readonly #values = restValues();
  readonly #speeds = zeroes();
  readonly #from = new Map<ExKey, number>();
  readonly #diffs = new Map<string, number>();
  #name = NEUTRAL;
  #previous = NEUTRAL;
  #start = EXPRESSION.never;

  public constructor(table: ExpressionTable) {
    this.#table = table;
  }

  public get name(): string {
    return this.#name;
  }

  public get table(): ExpressionTable {
    return this.#table;
  }

  public get values(): Readonly<ExValues> {
    return this.#values;
  }

  public get diffs(): ReadonlyMap<string, number> {
    return this.#diffs;
  }

  public get current(): ExpressionSpec {
    return this.#specOf(this.#name);
  }

  public readonly elapsed = (time: number): number => (time - this.#start) / EXPRESSION.millis;

  public readonly set = (name: string, now: number): boolean => {
    if (!Rec.has(this.#table, name)) {
      return false;
    }
    const changed = name !== this.#name;
    const before = this.current;
    if (changed) {
      this.#begin(before, now);
    }
    this.#name = name;
    return changed && irisSet(this.current) !== irisSet(before);
  };

  public readonly fix = (): void => {
    const spec = this.current;
    for (const key of EX_KEYS) {
      this.#values[key] = amountOf(spec, key);
    }
    this.#values.eyeMul = scaleOf(spec, "eyeMul");
    this.#values.mouthWidth = scaleOf(spec, "mouthWidth");
    this.#values.eyeMulR = scaleOf(spec, "eyeMulR");
    this.#values.eyeMulL = scaleOf(spec, "eyeMulL");
    for (const diff of spec.diffs ?? []) {
      this.#diffs.set(diff, ONE);
    }
  };

  public readonly step = (
    dt: number,
    at: { readonly time: number; readonly live: number },
  ): void => {
    const spec = this.current;
    const follow = followOf(dt, EXPRESSION.follow);
    if (at.live <= ZERO) {
      for (const key of EX_KEYS) {
        this.#values[key] += (amountOf(spec, key) - this.#values[key]) * follow;
      }
    } else {
      this.#spring(dt, { spec, live: at.live, elapsed: this.elapsed(at.time) });
    }
    this.#settle(spec, { eye: followOf(dt, EXPRESSION.eyeFollow), mouth: follow });
  };

  public readonly weigh = (keys: readonly string[], at: DiffWeighing): void => {
    const shown = Branch.pick(
      at.hide && at.elapsed < EXPRESSION.hideFor,
      this.#specOf(this.#previous),
      this.current,
    );
    const on = new Set(shown.diffs);
    const rate = followOf(at.dt, Branch.pick(at.hide, EXPRESSION.hideFollow, EXPRESSION.follow));
    for (const key of keys) {
      const weight = this.#diffs.get(key) ?? ZERO;
      this.#diffs.set(key, weight + (Number(on.has(key)) - weight) * rate);
    }
  };

  readonly #begin = (before: ExpressionSpec, now: number): void => {
    for (const key of EX_KEYS) {
      this.#from.set(key, amountOf(before, key));
    }
    this.#previous = this.#name;
    this.#start = now;
  };

  readonly #specOf = (name: string): ExpressionSpec =>
    Option.getOrElse(Rec.get(this.#table, name), (): ExpressionSpec => ({}));

  readonly #spring = (
    dt: number,
    at: { readonly spec: ExpressionSpec; readonly live: number; readonly elapsed: number },
  ): void => {
    const steps = Math.max(ONE, Math.ceil(dt / EXPRESSION.substep));
    const step = dt / steps;
    const early = Math.min(at.live, ONE);
    for (const key of EX_KEYS) {
      const dynamics = DYNAMICS[key] ?? FALLBACK;
      const goal = amountOf(at.spec, key);
      const aim = Branch.pick(
        at.elapsed < dynamics.delay * early,
        this.#from.get(key) ?? goal,
        goal,
      );
      this.#springKey(key, { aim, dynamics, live: at.live, steps, step });
    }
  };

  readonly #springKey = (
    key: ExKey,
    at: {
      readonly aim: number;
      readonly dynamics: Dynamics;
      readonly live: number;
      readonly steps: number;
      readonly step: number;
    },
  ): void => {
    const omega = TAU * at.dynamics.rate;
    const damping = dampingOf(at.dynamics, at.live);
    let speed = this.#speeds[key];
    for (let index = ZERO; index < at.steps; index += ONE) {
      speed +=
        (omega * omega * (at.aim - this.#values[key]) - TWO * damping * omega * speed) * at.step;
      this.#values[key] += speed * at.step;
    }
    this.#speeds[key] = speed;
  };

  readonly #settle = (
    spec: ExpressionSpec,
    follow: { readonly eye: number; readonly mouth: number },
  ): void => {
    const values = this.#values;
    values.eyeMul += (scaleOf(spec, "eyeMul") - values.eyeMul) * follow.eye;
    values.eyeMulR += (scaleOf(spec, "eyeMulR") - values.eyeMulR) * follow.eye;
    values.eyeMulL += (scaleOf(spec, "eyeMulL") - values.eyeMulL) * follow.eye;
    values.mouthWidth += (scaleOf(spec, "mouthWidth") - values.mouthWidth) * follow.mouth;
  };
}
