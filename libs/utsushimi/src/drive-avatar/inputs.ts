import { Option, pipe } from "effect";

import type { Blink } from "./blink.ts";
import type { FaceReading } from "./camera.ts";
import type { ParamState } from "./params.ts";
import { Performer } from "./performer.ts";
import { oneHot, quietInput } from "./rehearse.ts";
import { MODE } from "./setup.ts";
import type { Mode } from "./setup.ts";
import { Voicing } from "./voicing.ts";
import type { LipReading, VoicingParts } from "./voicing.ts";

/** @hime5 utsushimi.inputs.sources */
export interface Sources {
  readonly lip: Option.Option<() => LipReading>;
  readonly face: Option.Option<(time: number) => Option.Option<FaceReading>>;
}

/** @hime5 utsushimi.inputs.stage-hooks */
export interface StageHooks {
  readonly express: (name: string) => void;
}

/** @hime5 utsushimi.inputs.input-parts */
export interface InputParts extends VoicingParts {
  readonly draw: () => number;
  readonly params: ParamState;
  readonly blink: Blink;
  readonly stage: StageHooks;
}

/** @hime5 utsushimi.inputs.eye-max */
const EYE_MAX = 1.2;

export class Inputs {
  readonly #parts: InputParts;
  readonly #voicing: Voicing;
  readonly #performer: Performer;
  #sources: Sources = { lip: Option.none(), face: Option.none() };
  #mirror = true;

  public constructor(parts: InputParts) {
    this.#parts = parts;
    this.#voicing = new Voicing(parts);
    this.#performer = new Performer({ params: parts.params, draw: parts.draw });
  }

  public get voice(): Voicing["voice"] {
    return this.#voicing.voice;
  }

  public get bodyAct(): number {
    return this.#performer.bodyAct;
  }

  public get micOn(): boolean {
    return Option.isSome(this.#sources.lip);
  }

  public readonly mirror = (on: boolean): void => {
    this.#mirror = on;
  };

  public readonly preview = (seconds: number): void => {
    this.#performer.preview(seconds);
  };

  public get voicing(): Voicing {
    return this.#voicing;
  }

  public readonly rest = (): void => {
    this.#voicing.rest();
  };

  public readonly pointAt = (x: number, y: number): void => {
    this.#performer.pointAt(x, y);
  };

  public readonly attach = (sources: Sources): void => {
    this.#sources = sources;
  };

  public readonly enter = (mode: Mode): void => {
    if (mode !== MODE.demo && this.#performer.performing) {
      this.#leaveDemo();
    }
    if (mode === MODE.demo) {
      this.#performer.restart();
    }
  };

  readonly #leaveDemo = (): void => {
    this.#performer.stop();
    if (!this.micOn) {
      this.#voicing.rest();
    }
  };

  public readonly update = (
    time: number,
    at: { readonly mode: Mode; readonly now: number },
  ): void => {
    this.#voicing.speak(time, this.#sources.lip);
    if (at.mode === MODE.manual) {
      return;
    }
    if (at.mode === MODE.camera) {
      this.#track(time);
      return;
    }
    this.#live(time, at);
    this.#blinkEyes(time, at.mode === MODE.demo);
  };

  readonly #live = (time: number, at: { readonly mode: Mode; readonly now: number }): void => {
    if (at.mode === MODE.demo) {
      this.#perform(time, at.now);
      return;
    }
    this.#performer.follow(time);
    this.#performer.bend(time);
  };

  readonly #track = (time: number): void => {
    pipe(
      this.#sources.face,
      Option.flatMap((read) => read(time)),
      Option.map((reading) => {
        this.#performer.track(reading, { mirror: this.#mirror, micOn: this.micOn });
        return reading;
      }),
    );
  };

  readonly #perform = (time: number, now: number): void => {
    const { blink, stage } = this.#parts;
    const voice = this.#performer.perform(time, {
      now,
      blinking: blink.running,
      schedule: blink.schedule,
      express: stage.express,
      speaking: !this.micOn && !this.#voicing.holding,
    });
    if (Option.isSome(voice)) {
      this.#voicing.apply(
        Option.match(voice.value, {
          onNone: () => quietInput,
          onSome: (said) => ({ ...quietInput, weights: oneHot(said.vowel), volume: said.volume }),
        }),
      );
    }
  };

  readonly #blinkEyes = (time: number, demo: boolean): void => {
    const open = this.#parts.blink.openAt(time);
    const eyes = this.#performer.eyes(demo);
    this.#parts.params.aim("eyeR", Math.min(open * eyes.right, EYE_MAX));
    this.#parts.params.aim("eyeL", Math.min(open * eyes.left, EYE_MAX));
  };
}
