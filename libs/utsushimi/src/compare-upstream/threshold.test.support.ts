import { Option, Record as Rec, Schema, pipe } from "effect";

import noise from "./noise.json" with { type: "json" };
import type { Target } from "./poses.test.support.ts";

/** @hime5 utsushimi.threshold.test.support.noise-record */
export const NoiseRecord = Schema.Struct({ ratio: Schema.Finite, maxDelta: Schema.Finite });

export type Noise = typeof NoiseRecord.Type;

/** @hime5 utsushimi.threshold.test.support.noise-file */
export const NoiseFile = Schema.Record(Schema.String, NoiseRecord);

/** @hime5 utsushimi.threshold.test.support.noise-text */
export const NoiseText = Schema.fromJsonString(NoiseFile);

/** @hime5 utsushimi.threshold.test.support.recorded */
const RECORDED: Readonly<Record<string, Noise | undefined>> = noise;

/** @hime5 utsushimi.threshold.test.support.safety-factor */
export const SAFETY_FACTOR = 2;

/** @hime5 utsushimi.threshold.test.support.floor-ratio */
export const FLOOR_RATIO = 0.0005;

/** @hime5 utsushimi.threshold.test.support.no-noise */
export const NO_NOISE: Noise = { ratio: 0, maxDelta: 0 };

export const noiseKey = ({ model, pose }: Target): string => `${model}/${pose.id}`;

export const recordedNoise = (target: Target): Noise =>
  pipe(
    RECORDED,
    Rec.get(noiseKey(target)),
    Option.flatMap(Option.fromNullishOr),
    Option.getOrElse(() => NO_NOISE),
  );

export const allowedRatio = (target: Target): number =>
  Math.max(recordedNoise(target).ratio * SAFETY_FACTOR, FLOOR_RATIO);
