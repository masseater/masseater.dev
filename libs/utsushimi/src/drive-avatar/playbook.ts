import { Option, pipe } from "effect";

import { ZERO } from "#/consts.ts";

import { Gestures, Motions, STILL } from "./gestures.ts";
import type { Motion } from "./gestures.ts";
import type { Cue, Swing } from "./script.ts";

/** @hime5 utsushimi.playbook.gesture */
const GESTURE = {
  nod: "nod",
  shake: "shake",
  hop: "hop",
  laugh: "laugh",
  spin: "spin",
} as const;

const SWINGS = [GESTURE.nod, GESTURE.shake] as const;

const BURSTS = [GESTURE.hop, GESTURE.laugh, GESTURE.spin] as const;

const ORDER = [...SWINGS, ...BURSTS] as const;

type Swinging = (typeof SWINGS)[number];
type Bursting = (typeof BURSTS)[number];
type GestureName = (typeof ORDER)[number];

/** @hime5 utsushimi.playbook.playing */
interface Playing {
  readonly start: number;
  readonly swing: Option.Option<Swing>;
  readonly size: number;
}

const isSwing = (name: GestureName): name is Swinging =>
  name === GESTURE.nod || name === GESTURE.shake;

const playOf = (name: GestureName, play: Playing, elapsed: number): Motion => {
  if (isSwing(name)) {
    return Option.match(play.swing, {
      onNone: () => STILL,
      onSome: (swing) => Gestures[name](swing, elapsed),
    });
  }
  return Gestures[name](play.size, elapsed);
};

export class Playbook {
  readonly #playing = new Map<GestureName, Playing>();

  public readonly clear = (): void => {
    this.#playing.clear();
  };

  public readonly play = (cue: Cue, time: number): void => {
    for (const name of SWINGS) {
      this.#swing(name, Option.fromNullishOr(cue[name]), time);
    }
    for (const name of BURSTS) {
      this.#burst(name, Option.fromNullishOr(cue[name]), time);
    }
  };

  public readonly at = (seconds: number): Motion => {
    let motion = STILL;
    for (const name of ORDER) {
      motion = this.#add(motion, { name, seconds });
    }
    return motion;
  };

  readonly #add = (
    motion: Motion,
    at: { readonly name: GestureName; readonly seconds: number },
  ): Motion =>
    pipe(
      Option.fromNullishOr(this.#playing.get(at.name)),
      Option.match({
        onNone: () => motion,
        onSome: (play) => Motions.add(motion, playOf(at.name, play, at.seconds - play.start)),
      }),
    );

  readonly #swing = (name: Swinging, swing: Option.Option<Swing>, time: number): void => {
    if (Option.isSome(swing)) {
      this.#playing.set(name, { start: time, swing, size: ZERO });
    }
  };

  readonly #burst = (name: Bursting, size: Option.Option<number>, time: number): void => {
    if (Option.isSome(size) && size.value !== ZERO) {
      this.#playing.set(name, { start: time, swing: Option.none(), size: size.value });
    }
  };
}
