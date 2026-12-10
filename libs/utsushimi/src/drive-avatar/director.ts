import { Option } from "effect";

import { ZERO } from "#/consts.ts";
import type { Weights } from "#/weights.ts";

import { Blink } from "./blink.ts";
import { Expression } from "./expression.ts";
import { NEUTRAL, expressionsOf } from "./expressions.ts";
import { Inputs } from "./inputs.ts";
import type { InputParts, Sources } from "./inputs.ts";
import { MouthKeys } from "./mouth-keys.ts";
import type { MouthView } from "./mouth-keys.ts";
import { ParamState } from "./params.ts";
import { MODE } from "./setup.ts";
import type { DirectorSetup, Mode } from "./setup.ts";

/** @hime5 utsushimi.director.director */
const DIRECTOR = { hideFor: 0.4, millis: 1000 };

export class Director {
  public readonly params: ParamState;
  public readonly expression: Expression;
  readonly #blink: Blink;
  readonly #mouthKeys = new MouthKeys();
  readonly #inputs: Inputs;
  readonly #tune: DirectorSetup["tune"];
  readonly #eyeTune: DirectorSetup["eyeTune"];
  readonly #user: DirectorSetup["user"];
  readonly #listeners: ((mode: Mode) => void)[] = [];
  readonly #faces: ((name: string) => void)[] = [];
  #mode: Mode;
  #lastLive: Mode = "mouse";
  #fixed = false;
  #idle = true;
  #now = ZERO;

  public constructor(setup: DirectorSetup) {
    this.params = new ParamState(setup.defaults);
    this.expression = new Expression(expressionsOf(setup.spec));
    this.#blink = new Blink(setup.draw);
    this.#tune = setup.tune;
    this.#eyeTune = setup.eyeTune;
    this.#user = setup.user;
    this.#mode = setup.mode;
    this.#inputs = new Inputs(this.#partsOf(setup));
    this.#begin(setup);
  }

  public get idle(): boolean {
    return this.#idle;
  }

  public get mode(): Mode {
    return this.#mode;
  }

  public get lastLive(): Mode {
    return this.#lastLive;
  }

  public get inputs(): Inputs {
    return this.#inputs;
  }

  public readonly attach = (sources: Sources): void => {
    this.#inputs.attach(sources);
  };

  public readonly setMode = (mode: Mode): void => {
    this.#leave(mode);
    this.#mode = mode;
    this.#idle = !(mode === MODE.manual && this.#fixed);
    for (const listener of this.#listeners) {
      listener(mode);
    }
    this.#inputs.enter(mode);
  };

  readonly #leave = (mode: Mode): void => {
    if (this.#mode === MODE.demo && mode !== MODE.demo) {
      this.express(NEUTRAL);
    }
    if (mode !== MODE.manual) {
      this.#lastLive = mode;
    }
  };

  public readonly watchMode = (listener: (mode: Mode) => void): void => {
    this.#listeners.push(listener);
    listener(this.#mode);
  };

  public readonly preview = (): void => {
    if (this.#mode === MODE.manual) {
      this.setMode(this.#lastLive);
    }
    if (this.#mode === MODE.mouse) {
      this.#inputs.preview(this.#now / DIRECTOR.millis);
    }
  };

  public readonly blinkNow = (): void => {
    if (this.#mode === MODE.manual || this.#mode === MODE.camera) {
      this.setMode(MODE.mouse);
    }
    if (!this.#blink.running) {
      this.#blink.schedule(ZERO);
    }
  };

  public readonly express = (name: string): void => {
    const irisChanged = this.expression.set(name, this.#now);
    if (irisChanged && this.#blinkFree()) {
      this.#blink.schedule(this.#now);
    }
    for (const face of this.#faces) {
      face(this.expression.name);
    }
  };

  public readonly watchExpression = (listener: (name: string) => void): void => {
    this.#faces.push(listener);
    listener(this.expression.name);
  };

  readonly #blinkFree = (): boolean =>
    this.#tune.exprLive > ZERO && this.#mode !== MODE.manual && !this.#blink.running;

  public readonly step = (
    time: number,
    at: { readonly dt: number; readonly diffs: readonly string[] },
  ): void => {
    this.#inputs.update(time, { mode: this.#mode, now: this.#now });
    this.params.step(at.dt, this.#eyeTune.gazeBounce * this.#user.puru);
    this.#now = time;
    const elapsed = this.expression.elapsed(time);
    this.expression.step(at.dt, { time, live: this.#tune.exprLive });
    const hide =
      this.#tune.exprLive > ZERO &&
      this.#mode !== MODE.manual &&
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
      return MODE.manual;
    }
    return this.#mode;
  };
}
