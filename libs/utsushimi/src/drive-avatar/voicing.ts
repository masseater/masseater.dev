import { Option, Record as Rec } from "effect";

import { ONE, ZERO } from "#/consts.ts";
import type { AvatarSpec } from "#/rig/index.ts";
import type { Vowel, VowelWeights } from "#/vowels.ts";

import type { ParamState } from "./params.ts";
import { Rehearse, oneHot } from "./rehearse.ts";
import { SHAPE_TARGETS, SILENT, VowelMouth, voiceOf } from "./vowels.ts";
import type { Voice, VowelInput } from "./vowels.ts";

/** @hime5 utsushimi.voicing.lip-reading */
export interface LipReading {
  readonly weights: VowelWeights;
  readonly volume: number;
  readonly voiced: number;
}

/** @hime5 utsushimi.voicing.voicing-parts */
export interface VoicingParts {
  readonly spec: AvatarSpec;
  readonly params: ParamState;
  readonly vowel: Option.Option<Vowel>;
  readonly talkDemo: boolean;
  readonly lipDemo: boolean;
}

/** @hime5 utsushimi.voicing.voicing */
const VOICING = {
  talk: "こんにちは、くらげちゃんです。きょうも いちにち、よろしくおねがいします。えへへ、うまく しゃべれてるかな。みてくれて、ありがとー。",
};

/** @hime5 utsushimi.voicing.loud */
const LOUD: Omit<VowelInput, "weights"> = { volume: ONE, voiced: ONE, loud: Option.some(ONE) };

export class Voicing {
  readonly #parts: VoicingParts;
  readonly #vowels: VowelMouth;
  readonly #talkLine: ReturnType<typeof Rehearse.lineOf>;
  #vowel: Option.Option<Vowel>;
  #talk: Option.Option<number>;
  #lipDemo: Option.Option<number>;
  #voice: Voice = { weights: SILENT, volume: ZERO };

  public constructor(parts: VoicingParts) {
    this.#parts = parts;
    this.#vowels = new VowelMouth(parts.spec, parts.params.defaults);
    this.#talkLine = Rehearse.lineOf(parts.spec.talkDemo ?? VOICING.talk);
    this.#vowel = parts.vowel;
    this.#talk = Option.liftPredicate(ZERO, () => parts.talkDemo);
    this.#lipDemo = Option.liftPredicate(ZERO, () => parts.lipDemo);
  }

  public get voice(): Voice {
    return this.#voice;
  }

  public get holding(): boolean {
    return Option.isSome(this.#vowel);
  }

  public get talking(): boolean {
    return Option.isSome(this.#talk);
  }

  public readonly hold = (vowel: Option.Option<Vowel>): void => {
    this.#vowel = vowel;
  };

  public readonly talk = (start: Option.Option<number>): void => {
    this.#talk = start;
  };

  public readonly recite = (start: number): void => {
    this.#lipDemo = Option.some(start);
  };

  public readonly apply = (input: VowelInput): void => {
    this.#voice = voiceOf(input);
    const targets = this.#vowels.targetsOf(input);
    for (const [key, param] of Rec.toEntries(SHAPE_TARGETS)) {
      this.#parts.params.aim(param, targets[key]);
    }
  };

  public readonly rest = (): void => {
    this.#voice = { ...this.#voice, volume: ZERO };
    const { resting } = this.#vowels;
    for (const [key, param] of Rec.toEntries(SHAPE_TARGETS)) {
      this.#parts.params.aim(param, resting[key]);
    }
  };

  public readonly speak = (time: number, lip: Option.Option<() => LipReading>): void => {
    const vowel = this.#vowel;
    if (Option.isSome(vowel)) {
      this.apply({ weights: oneHot(vowel.value), ...LOUD });
      return;
    }
    this.#speakFreely(time, lip);
  };

  readonly #speakFreely = (time: number, lip: Option.Option<() => LipReading>): void => {
    if (Option.isSome(lip)) {
      this.apply({ ...lip.value(), loud: Option.none() });
      return;
    }
    if (Option.isSome(this.#talk)) {
      this.apply(Rehearse.talkAt(this.#talkLine, { time, start: this.#talk.value }));
      return;
    }
    if (Option.isSome(this.#lipDemo)) {
      this.#lipRound(time, this.#lipDemo.value);
    }
  };

  readonly #lipRound = (time: number, start: number): void => {
    const round = Rehearse.lipAt({ time, start });
    if (round.over) {
      this.#lipDemo = Option.liftPredicate(Rehearse.seconds(time), () => this.#parts.lipDemo);
    }
    this.apply(round.input);
  };
}
