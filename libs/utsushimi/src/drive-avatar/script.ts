import { Array as Arr, Option, pipe } from "effect";

import { ZERO } from "#/consts.ts";

import SCRIPT from "./demo-script.json" with { type: "json" };
import { Talk } from "./talk.ts";
import type { Line } from "./talk.ts";

/** @hime5 utsushimi.script.swing */
export interface Swing {
  readonly count: number;
  readonly amp: number;
  readonly period: number;
}

/** @hime5 utsushimi.script.cue */
export interface Cue {
  readonly wait?: number;
  readonly afterSpeech?: number;
  readonly look?: readonly number[];
  readonly follow?: number;
  readonly duration?: number;
  readonly lag?: number;
  readonly expression?: string;
  readonly eye?: number;
  readonly eyeRate?: number;
  readonly smile?: number;
  readonly tilt?: number;
  readonly wink?: number;
  readonly lean?: number;
  readonly sink?: number;
  readonly blink?: number;
  readonly say?: string;
  readonly head?: readonly number[];
  readonly nod?: Swing;
  readonly shake?: Swing;
  readonly hop?: number;
  readonly laugh?: number;
  readonly spin?: number;
}

/** @hime5 utsushimi.script.timed-cue */
export interface TimedCue {
  readonly cue: Cue;
  readonly time: number;
  readonly line: Option.Option<Line>;
}

/** @hime5 utsushimi.script.cues */
const CUES: readonly Cue[] = SCRIPT;

/** @hime5 utsushimi.script.clock */
interface Clock {
  readonly time: number;
  readonly speechEnd: number;
}

const timeOf = (cue: Cue, clock: Clock): number =>
  Option.match(Option.fromNullishOr(cue.afterSpeech), {
    onSome: (after) => Math.max(clock.time, clock.speechEnd) + after,
    onNone: () => clock.time + (cue.wait ?? ZERO),
  });

const speechEndOf = (
  line: Option.Option<Line>,
  at: { readonly time: number; readonly before: number },
): number =>
  Option.match(line, {
    onNone: () => at.before,
    onSome: (spoken) => at.time + spoken.end,
  });

const timeline = (): readonly TimedCue[] => {
  const timed: TimedCue[] = [];
  let clock: Clock = { time: ZERO, speechEnd: ZERO };
  for (const cue of CUES) {
    const time = timeOf(cue, clock);
    const line = Option.map(Option.fromNullishOr(cue.say), Talk.lineOf);
    timed.push({ cue, time, line });
    clock = { time, speechEnd: speechEndOf(line, { time, before: clock.speechEnd }) };
  }
  return timed;
};

/** @hime5 utsushimi.script.timeline */
export const TIMELINE = timeline();

/** @hime5 utsushimi.script.script-length */
export const SCRIPT_LENGTH = pipe(
  Arr.last(TIMELINE),
  Option.match({ onNone: () => ZERO, onSome: (last) => last.time }),
);
