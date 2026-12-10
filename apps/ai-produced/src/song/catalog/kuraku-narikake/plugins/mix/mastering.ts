import { scoreOf } from "@masseater.dev/fumx-studio/studio";
import { Schema } from "effect";

import mastering from "#/song/catalog/kuraku-narikake/plugins/mix/score/mastering.json";

import { KIND } from "./coefficients.ts";

/** @hime5 ai-produced.kuraku-narikake.mastering.knee-schema */
const KneeSchema = Schema.Struct({ threshold: Schema.Finite, knee: Schema.Finite });

/** @hime5 ai-produced.kuraku-narikake.mastering.band-schema */
const BandSchema = Schema.Struct({
  threshold: Schema.Finite,
  ratio: Schema.Finite,
  attack: Schema.Finite,
  release: Schema.Finite,
  knee: Schema.Finite,
  makeup: Schema.Finite,
  clip: KneeSchema,
});

/** @hime5 ai-produced.kuraku-narikake.mastering.drum-schema */
const DrumSchema = Schema.Struct({
  threshold: Schema.Finite,
  ratio: Schema.Finite,
  attack: Schema.Finite,
  release: Schema.Finite,
  makeup: Schema.Finite,
  sidechainHighPass: Schema.Finite,
  pre: Schema.Finite,
  post: Schema.Finite,
  clip: KneeSchema,
  out: Schema.Finite,
});

/** @hime5 ai-produced.kuraku-narikake.mastering.eq-schema */
const EqSchema = Schema.Struct({
  kind: Schema.Literals([KIND.peak, KIND.high]),
  hertz: Schema.Finite,
  resonance: Schema.Finite,
  gain: Schema.Finite,
});

/** @hime5 ai-produced.kuraku-narikake.mastering.limit-schema */
const LimitSchema = Schema.Struct({
  ceiling: Schema.Finite,
  lookahead: Schema.Finite,
  release: Schema.Finite,
  every: Schema.Finite,
  truePeak: Schema.Boolean,
});

/** @hime5 ai-produced.kuraku-narikake.mastering.mastering-schema */
const MasteringSchema = Schema.Struct({
  drum: DrumSchema,
  butterworth: Schema.Finite,
  highPass: Schema.Finite,
  eq: Schema.Array(EqSchema),
  monoBelow: Schema.Finite,
  width: Schema.Finite,
  crossover: Schema.Struct({ low: Schema.Finite, high: Schema.Finite }),
  bands: Schema.Tuple([BandSchema, BandSchema, BandSchema]),
  gain: Schema.Finite,
  clip: KneeSchema,
  limit: LimitSchema,
  every: Schema.Finite,
  block: Schema.Finite,
  slew: Schema.Finite,
  fade: Schema.Struct({ before: Schema.Finite, length: Schema.Finite }),
  ceiling: Schema.Finite,
});

/** @hime5 ai-produced.mastering.mastering */
export const MASTERING = scoreOf(MasteringSchema)("mastering", mastering);
