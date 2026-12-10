import type { Effect as SongEffect } from "@r_masseater/fumx";
import { Effect, Option } from "effect";

import { decibels } from "#/dsp/index.ts";
import type { Bus } from "#/studio/index.ts";
import { compressionCurve, heldCurve, limitCurve } from "#/studio/index.ts";

import type { EffectOf } from "./effect-kinds.ts";
import { Unplayable } from "./unplayable.ts";

/** @hime5 fumx-studio.stages.every */
export const EVERY = 64;

/** @hime5 fumx-studio.stages.none */
const NONE = 0;

/** @hime5 fumx-studio.stages.default-attack-ms */
const DEFAULT_ATTACK_MS = 10;

/** @hime5 fumx-studio.stages.default-release-ms */
const DEFAULT_RELEASE_MS = 120;

/** @hime5 fumx-studio.stages.default-lookahead-ms */
const DEFAULT_LOOKAHEAD_MS = 5;

/** @hime5 fumx-studio.stages.default-limit-release-ms */
const DEFAULT_LIMIT_RELEASE_MS = 80;

/** @hime5 fumx-studio.render-song.stages.curve */
export type Curve = Float32Array<ArrayBuffer>;

export const compCurve =
  (frames: number) =>
  (bus: Bus) =>
  (effect: EffectOf<"comp">): Curve =>
    compressionCurve(frames)({
      every: EVERY,
      threshold: effect.thresholdDecibels,
      ratio: effect.ratio,
      attack: Option.getOrElse(effect.attackMilliseconds, () => DEFAULT_ATTACK_MS),
      release: Option.getOrElse(effect.releaseMilliseconds, () => DEFAULT_RELEASE_MS),
      makeup: Option.getOrElse(effect.makeupDecibels, () => NONE),
    })(bus).curve;

export const limitCurveOf =
  (bus: Bus) =>
  (effect: EffectOf<"limit">): Curve =>
    limitCurve({
      ceiling: effect.ceilingDecibels,
      lookahead: Option.getOrElse(effect.lookaheadMilliseconds, () => DEFAULT_LOOKAHEAD_MS),
      release: Option.getOrElse(effect.releaseMilliseconds, () => DEFAULT_LIMIT_RELEASE_MS),
      every: EVERY,
      truePeak: true,
    })(bus).curve;

export const stageOf =
  (frames: number) =>
  (bus: Bus) =>
  (effect: SongEffect): Effect.Effect<Curve, Unplayable> => {
    if (effect.kind === "gain") {
      return Effect.succeed(heldCurve(frames)({ every: EVERY, level: decibels(effect.decibels) }));
    }
    if (effect.kind === "comp") {
      return Effect.succeed(compCurve(frames)(bus)(effect));
    }
    if (effect.kind === "limit") {
      return Effect.succeed(limitCurveOf(bus)(effect));
    }
    return Effect.fail(Unplayable.make({ part: `master ${effect.kind}` }));
  };
