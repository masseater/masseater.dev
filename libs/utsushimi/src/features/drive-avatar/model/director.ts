import { Option, pipe } from "effect";

import { ZERO } from "#/shared/lib/consts.ts";
import type { Weights } from "#/shared/lib/weights.ts";

import { Blink } from "./blink.ts";
import { Expression } from "./expression.ts";
import { NEUTRAL, expressionsOf } from "./expressions.ts";
import { Inputs } from "./inputs.ts";
import type { InputParts, Sources } from "./inputs.ts";
import { MouthKeys } from "./mouth-keys.ts";
import type { MouthView } from "./mouth-keys.ts";
import { ParamState } from "./params.ts";
import type { DirectorSetup, Mode } from "./setup.ts";

const DIRECTOR = { hideFor: 0.4, yaw: 30, pitch: 25 };

const DIRECTIONS = [
  { across: -1, up: 1 },
  { across: 0, up: 1 },
  { across: 1, up: 1 },
  { across: -1, up: 0 },
  { across: 0, up: 0 },
  { across: 1, up: 0 },
  { across: -1, up: -1 },
  { across: 0, up: -1 },
  { across: 1, up: -1 },
] as const;

export class Director {
  public readonly params: ParamState;
  public readonly expression: Expression;
  readonly #blink: Blink;
  readonly #mouthKeys = new MouthKeys();
  readonly #inputs: Inputs;
  readonly #tune: DirectorSetup["tune"];
  readonly #bounce: number;
  #mode: Mode;
  #fixed = false;
  #idle = true;
  #now = ZERO;

  public constructor(setup: DirectorSetup) {
    this.params = new ParamState(setup.defaults);
    this.expression = new Expression(expressionsOf(setup.spec));
    this.#blink = new Blink(setup.draw);
    this.#tune = setup.tune;
    this.#bounce = setup.eyeTune.gazeBounce * setup.user.puru;
    this.#mode = setup.mode;
    this.#inputs = new Inputs(this.#partsOf(setup));
    this.#begin(setup);
  }

  public get idle(): boolean {
    return this.#idle;
  }

  public get inputs(): Inputs {
    return this.#inputs;
  }

  public readonly attach = (sources: Sources): void => {
    this.#inputs.attach(sources);
  };

  public readonly look = (direction: number): void => {
    pipe(
      Option.fromNullishOr(DIRECTIONS[direction]),
      Option.map(({ across, up }) => {
        this.setMode("manual");
        this.params.aim("yaw", across * DIRECTOR.yaw);
        this.params.aim("pitch", up * DIRECTOR.pitch);
        this.params.aim("roll", ZERO);
        this.params.aim("bodyX", ZERO);
        return direction;
      }),
    );
  };

  public readonly setMode = (mode: Mode): void => {
    if (this.#mode === "demo" && mode !== "demo") {
      this.express(NEUTRAL);
    }
    this.#mode = mode;
    this.#idle = !(mode === "manual" && this.#fixed);
    this.#inputs.enter(mode);
  };

  public readonly express = (name: string): void => {
    const irisChanged = this.expression.set(name, this.#now);
    if (irisChanged && this.#blinkFree()) {
      this.#blink.schedule(this.#now);
    }
  };

  readonly #blinkFree = (): boolean =>
    this.#tune.exprLive > ZERO && this.#mode !== "manual" && !this.#blink.running;

  public readonly step = (
    time: number,
    at: { readonly dt: number; readonly diffs: readonly string[] },
  ): void => {
    this.#inputs.update(time, { mode: this.#mode, now: this.#now });
    this.params.step(at.dt, this.#bounce);
    this.#now = time;
    const elapsed = this.expression.elapsed(time);
    this.expression.step(at.dt, { time, live: this.#tune.exprLive });
    const hide =
      this.#tune.exprLive > ZERO &&
      this.#mode !== "manual" &&
      elapsed < DIRECTOR.hideFor &&
      this.#blink.running;
    this.expression.weigh(at.diffs, { dt: at.dt, hide, elapsed });
  };

  public readonly mouthTargets = (view: MouthView, dt: number): Weights => {
    const { current, defaults } = this.params;
    return this.#mouthKeys.targetsOf(view, {
      dt,
      mouth: Option.fromNullishOr(this.expression.current.mouth),
      frown: current.mouthForm - defaults.mouthForm,
      voice: this.#inputs.voice,
      open: current.mouthOpen,
    });
  };

  readonly #partsOf = (setup: DirectorSetup): InputParts => ({
    spec: setup.spec,
    draw: setup.draw,
    params: this.params,
    blink: this.#blink,
    vowel: setup.vowel,
    talkDemo: setup.talkDemo,
    lipDemo: setup.lipDemo,
    stage: { express: this.express },
  });

  readonly #begin = (setup: DirectorSetup): void => {
    this.#fixed = this.params.placeAll(setup.params) || Option.isSome(setup.expression);
    this.setMode(this.#startMode());
    this.express(Option.getOrElse(setup.expression, () => NEUTRAL));
    if (this.#fixed) {
      this.expression.fix();
    }
    this.setMode(this.#startMode());
  };

  readonly #startMode = (): Mode => {
    if (this.#fixed) {
      return "manual";
    }
    return this.#mode;
  };
}
