import { Option, Predicate } from "effect";

import { SVF, svf, SAMPLE_RATE, isGiven, orDefault, drive } from "#/dsp/index.ts";
import type { Cutoff } from "#/dsp/index.ts";
import constants from "#/dsp/tuning.json";

import type { Bus } from "./bus.ts";
import { fieldOf } from "./field.ts";
import { isLowPassed, needsScratch, planOf, played, writerOf } from "./paste.ts";
import type { Desk, Paste, Plan } from "./paste.ts";
import type { Logged, Sweep } from "./placement.ts";

/** @hime5 fumx-studio.pasting.one */
const ONE = 1;

/** @hime5 fumx-studio.pasting.silent */
const SILENT = 0;

/** @hime5 fumx-studio.pasting.first */
const FIRST = 0;

/** @hime5 fumx-studio.pasting.step */
const STEP = 1;

/** @hime5 fumx-studio.pasting.tail */
const TAIL = 64;

/** @hime5 fumx-studio.pasting.octave */
const OCTAVE = 12;

/** @hime5 fumx-studio.pasting.unknown */
const UNKNOWN = "?";

const keyOf = (desk: Desk, plan: Plan, name: string): number | undefined => {
  const info = desk.table[name] ?? {};
  return plan.placement.midi ?? desk.labelOf(plan.x).midi ?? info.key ?? info.midi;
};

const pitchOf = (key: number | undefined, base: number): Readonly<{ pitch?: number }> => {
  if (Predicate.isUndefined(key)) {
    return {};
  }
  return { pitch: key + OCTAVE * Math.log2(base) };
};

/** @hime5 fumx-studio.studio.pasting.played */
interface Played {
  readonly track: string;
  readonly plan: Plan;
  readonly frames: number;
}

const entryOf =
  (desk: Desk) =>
  ({ track, plan, frames }: Played): Logged => {
    const sample = desk.labelOf(plan.x).name ?? UNKNOWN;
    const { placement } = plan;
    return {
      track,
      sample,
      start: plan.start / SAMPLE_RATE,
      duration: frames / SAMPLE_RATE,
      ...pitchOf(keyOf(desk, plan, sample), plan.base),
      gain: plan.gain,
      pan: plan.pan,
      offset: orDefault(SILENT)(placement.offset),
      ...fieldOf("glide")(placement.pitch),
      reversed: Predicate.isNotUndefined(placement.reverse),
    };
  };

const lowCutoffOf = (lowPass: number | Sweep, frames: number): Cutoff => {
  if (Predicate.isNumber(lowPass)) {
    return lowPass;
  }
  const ratio = lowPass.to / lowPass.from;
  return (index) => lowPass.from * ratio ** (index / frames);
};

const lowPassed = (scratch: Float32Array, plan: Plan, frames: number): void => {
  const { lowPass } = plan.placement;
  if (!isLowPassed(lowPass)) {
    return;
  }
  svf({
    kind: SVF.low,
    cutoff: lowCutoffOf(lowPass, frames),
    ...fieldOf("resonance")(plan.placement.resonance),
    from: FIRST,
    to: frames,
  })(scratch);
};

const finished = (scratch: Float32Array, plan: Plan, frames: number): void => {
  const { highPass, drive: driven } = plan.placement;
  if (isGiven(highPass)) {
    svf({
      kind: SVF.high,
      cutoff: highPass,
      resonance: constants.defaultResonance,
      from: FIRST,
      to: frames,
    })(scratch);
  }
  lowPassed(scratch, plan, frames);
  if (isGiven(driven)) {
    drive({ pre: driven, post: ONE / Math.tanh(driven), from: FIRST, to: frames })(scratch);
  }
  const tail = Math.min(frames, TAIL);
  for (let index = FIRST; index < tail; index += STEP) {
    scratch[frames - ONE - index] = (scratch[frames - ONE - index] ?? SILENT) * (index / tail);
  }
};

const mixedIn = (
  bus: Bus,
  plan: Plan,
  [scratch, frames]: readonly [Float32Array, number],
): void => {
  for (let index = FIRST; index < frames; index += STEP) {
    const value = scratch[index] ?? SILENT;
    const at = plan.start + index;
    if (bus.mono) {
      bus.left[at] = (bus.left[at] ?? SILENT) + value * plan.gain;
    } else {
      bus.left[at] = (bus.left[at] ?? SILENT) + value * plan.left;
      bus.right[at] = (bus.right[at] ?? SILENT) + value * plan.right;
    }
  }
};

const scratchFor = (plan: Plan): Option.Option<Float32Array> => {
  if (needsScratch(plan.placement)) {
    return Option.some(new Float32Array(plan.length));
  }
  return Option.none();
};

const logged = (desk: Desk, bus: Bus, [plan, frames]: readonly [Plan, number]): void => {
  const track = bus.name ?? "";
  if (Option.isSome(desk.log) && track !== "") {
    desk.log.value.push(entryOf(desk)({ track, plan, frames }));
  }
};

export const pasteOn =
  (desk: Desk) =>
  (paste: Paste): void => {
    const planned = planOf(desk)(paste);
    if (Option.isNone(planned)) {
      return;
    }
    const plan = planned.value;
    const scratch = scratchFor(plan);
    const frames = played(plan)(writerOf({ bus: paste.bus, plan, scratch }));
    logged(desk, paste.bus, [plan, frames]);
    if (Option.isSome(scratch)) {
      finished(scratch.value, plan, frames);
      mixedIn(paste.bus, plan, [scratch.value, frames]);
    }
  };
