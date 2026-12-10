import { Option, Predicate, pipe } from "effect";

import { ONE, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Values } from "#/vec.ts";

import { STILL } from "./gestures.ts";
import type { Motion } from "./gestures.ts";
import { Playbook } from "./playbook.ts";
import type { Cue, TimedCue } from "./script.ts";
import { Hearing } from "./speech.ts";
import type { Speech } from "./speech.ts";
import type { Line } from "./talk.ts";

/** @hime5 utsushimi.actor.stage */
export interface Stage {
  readonly now: number;
  readonly blinking: boolean;
  readonly schedule: (at: number) => void;
  readonly express: (name: string) => void;
}

/** @hime5 utsushimi.actor.actor */
const ACTOR = {
  follow: 0.6,
  duration: 0.5,
  eyeRate: 9,
  lag: 0.1,
  durationBase: 0.42,
  durationGain: 0.5,
  durationMax: 1,
  blinkJump: 0.45,
  blinkDelay: 20,
  resetStart: -9,
  resetDuration: 0.01,
  ease: 0.82,
  easeA: 10,
  easeB: 15,
  easeC: 6,
  yaw: 28,
  pitch: 25,
  arc: 4,
  arcGain: 1.6,
  rollFromYaw: 0.22,
};

/** @hime5 utsushimi.actor.rates */
const RATES = { tilt: 5, lean: 3, smile: 6, wink: 16, sink: 2.5 };

/** @hime5 utsushimi.actor.goals-by-name */
const GOAL = {
  tilt: "tilt",
  lean: "lean",
  smile: "smile",
  eye: "eye",
  wink: "wink",
  sink: "sink",
} as const;

const GOALS = [GOAL.tilt, GOAL.lean, GOAL.smile, GOAL.eye, GOAL.wink, GOAL.sink] as const;

type Goal = (typeof GOALS)[number];

/** @hime5 utsushimi.drive-avatar.actor.goals */
type Goals = Record<Goal, number>;

/** @hime5 utsushimi.actor.rest-goals */
const REST_GOALS: Goals = { tilt: ZERO, lean: ZERO, smile: ZERO, eye: ONE, wink: ZERO, sink: ZERO };

const ease = (ratio: number): number => {
  const eased = Num.clamp(ratio, ZERO, ONE) ** ACTOR.ease;
  return eased * eased * eased * (ACTOR.easeA - ACTOR.easeB * eased + ACTOR.easeC * eased * eased);
};

const aims = (cue: Cue): boolean =>
  Predicate.isNotNullish(cue.look) ||
  Predicate.isNotNullish(cue.head) ||
  Predicate.isNotNullish(cue.follow);

/** @hime5 utsushimi.actor.head */
export interface Head {
  readonly at: readonly [number, number];
  readonly motion: Motion;
}

export class Actor {
  #look: readonly number[] = [ZERO, ZERO];
  #from: readonly number[] = [ZERO, ZERO];
  #to: readonly number[] = [ZERO, ZERO];
  #headStart = ZERO;
  #headDuration = ACTOR.duration;
  #amp = ZERO;
  #follow = ACTOR.follow;
  readonly #goals: Goals = { ...REST_GOALS };
  readonly #now: Goals = { ...REST_GOALS };
  #eyeRate = ACTOR.eyeRate;
  #line = Option.none<Line>();
  #lineStart = ZERO;
  readonly #playbook = new Playbook();
  #eyes = { right: ONE, left: ONE };

  public get eyes(): { readonly right: number; readonly left: number } {
    return this.#eyes;
  }

  public get look(): readonly number[] {
    return this.#look;
  }

  public get smile(): number {
    return this.#now.smile;
  }

  public get lean(): number {
    return this.#now.lean;
  }

  public readonly reset = (): void => {
    this.#line = Option.none();
    this.#playbook.clear();
    this.#headStart = ACTOR.resetStart;
    this.#headDuration = ACTOR.resetDuration;
    this.#from = [ZERO, ZERO];
    this.#to = [ZERO, ZERO];
    this.#look = [ZERO, ZERO];
  };

  public readonly rest = (): void => {
    this.#eyes = { right: ONE, left: ONE };
  };

  public readonly fire = (timed: TimedCue, stage: Stage): void => {
    const { cue, time } = timed;
    if (aims(cue)) {
      this.#aim(cue, { time, stage });
    }
    if (cue.blink === ONE && !stage.blinking) {
      stage.schedule(stage.now);
    }
    pipe(Option.fromNullishOr(cue.expression), Option.map(stage.express));
    this.#setGoals(cue);
    this.#eyeRate = Option.getOrElse(Option.fromNullishOr(cue.eyeRate), () => ACTOR.eyeRate);
    this.#take(timed);
    this.#playbook.play(cue, time);
  };

  public readonly ease = (dt: number): void => {
    this.#follow1(GOAL.tilt, dt, RATES.tilt);
    this.#follow1(GOAL.lean, dt, RATES.lean);
    this.#follow1(GOAL.smile, dt, RATES.smile);
    this.#follow1(GOAL.eye, dt, this.#eyeRate);
    this.#follow1(GOAL.wink, dt, RATES.wink);
    this.#follow1(GOAL.sink, dt, RATES.sink);
    this.#eyes = { right: this.#now.eye, left: this.#now.eye * (ONE - this.#now.wink) };
  };

  public readonly headAt = (seconds: number): Head => {
    const at = this.#headPoint(seconds);
    const progress = Num.clamp((seconds - this.#headStart) / this.#headDuration, ZERO, ONE);
    const yaw = ACTOR.yaw * at[ZERO];
    const pitch =
      ACTOR.pitch * at[ONE] -
      ACTOR.arc * Math.sin(Math.PI * progress) * Math.min(ONE, this.#amp * ACTOR.arcGain);
    return {
      at,
      motion: {
        ...STILL,
        yaw,
        pitch,
        roll: this.#now.tilt - ACTOR.rollFromYaw * yaw,
        bodyY: -this.#now.sink,
      },
    };
  };

  public readonly speechAt = (seconds: number): Speech => {
    const heard = Hearing.hear(this.#line, seconds - this.#lineStart);
    if (heard.done) {
      this.#line = Option.none();
    }
    return heard.speech;
  };

  public readonly gesturesAt = (seconds: number): Motion => this.#playbook.at(seconds);

  readonly #take = (timed: TimedCue): void => {
    if (Option.isSome(timed.line)) {
      this.#line = timed.line;
      this.#lineStart = timed.time;
    }
  };

  readonly #follow1 = (goal: Goal, dt: number, rate: number): void => {
    this.#now[goal] += (this.#goals[goal] - this.#now[goal]) * (ONE - Math.exp(-dt * rate));
  };

  readonly #headPoint = (seconds: number): readonly [number, number] => {
    const ratio = ease((seconds - this.#headStart) / this.#headDuration);
    return [
      Num.lerp(Values.at(this.#from, ZERO), Values.at(this.#to, ZERO), ratio),
      Num.lerp(Values.at(this.#from, ONE), Values.at(this.#to, ONE), ratio),
    ];
  };

  readonly #aim = (cue: Cue, at: { readonly time: number; readonly stage: Stage }): void => {
    this.#from = this.#headPoint(at.time);
    const before = this.#look;
    this.#look = Option.getOrElse(Option.fromNullishOr(cue.look), () => this.#look);
    this.#follow = Option.getOrElse(Option.fromNullishOr(cue.follow), () => this.#follow);
    this.#to = Option.getOrElse(Option.fromNullishOr(cue.head), (): readonly number[] => [
      Values.at(this.#look, ZERO) * this.#follow,
      Values.at(this.#look, ONE) * this.#follow,
    ]);
    this.#amp = Math.hypot(
      Values.at(this.#to, ZERO) - Values.at(this.#from, ZERO),
      Values.at(this.#to, ONE) - Values.at(this.#from, ONE),
    );
    this.#headStart = at.time + Option.getOrElse(Option.fromNullishOr(cue.lag), () => ACTOR.lag);
    this.#headDuration = Option.getOrElse(Option.fromNullishOr(cue.duration), () =>
      Num.clamp(
        ACTOR.durationBase + ACTOR.durationGain * this.#amp,
        ACTOR.durationBase,
        ACTOR.durationMax,
      ),
    );
    this.#blinkOnJump(cue, { before, stage: at.stage });
  };

  readonly #blinkOnJump = (
    cue: Cue,
    at: { readonly before: readonly number[]; readonly stage: Stage },
  ): void => {
    const jump = Math.hypot(
      Values.at(this.#look, ZERO) - Values.at(at.before, ZERO),
      Values.at(this.#look, ONE) - Values.at(at.before, ONE),
    );
    if (cue.blink !== ZERO && jump > ACTOR.blinkJump && !at.stage.blinking) {
      at.stage.schedule(at.stage.now + ACTOR.blinkDelay);
    }
  };

  readonly #setGoals = (cue: Cue): void => {
    for (const goal of GOALS) {
      pipe(
        Option.fromNullishOr(cue[goal]),
        Option.map((value) => {
          this.#goals[goal] = value;
          return value;
        }),
      );
    }
  };
}
