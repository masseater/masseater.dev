import { Schema } from "effect";

import type { Point } from "#/dsp/index.ts";

/** @hime5 fumx-studio.studio.placement.sweep */
export interface Sweep {
  readonly from: number;
  readonly to: number;
}

/** @hime5 fumx-studio.studio.placement.reversal */
export interface Reversal {
  readonly from?: number;
}

/** @hime5 fumx-studio.studio.placement */
export interface Placement {
  readonly gain?: number;
  readonly pan?: number;
  readonly rate?: number;
  readonly semitones?: number;
  readonly offset?: number;
  readonly duration?: number;
  readonly attack?: number;
  readonly release?: number;
  readonly decay?: number;
  readonly pitch?: readonly Point[];
  readonly lowPass?: number | Sweep;
  readonly highPass?: number;
  readonly resonance?: number;
  readonly drive?: number;
  readonly reverse?: Reversal;
  readonly midi?: number;
}

/** @hime5 fumx-studio.studio.placement.glide */
const Glide = Schema.Array(Schema.Tuple([Schema.Finite, Schema.Finite]));

/** @hime5 fumx-studio.studio.placement.logged-schema */
export const LoggedSchema = Schema.Struct({
  track: Schema.String,
  sample: Schema.String,
  start: Schema.Finite,
  duration: Schema.Finite,
  pitch: Schema.optionalKey(Schema.Finite),
  gain: Schema.Finite,
  pan: Schema.Finite,
  offset: Schema.Finite,
  glide: Schema.optionalKey(Glide),
  reversed: Schema.Boolean,
  slice: Schema.optionalKey(Schema.Finite),
});

export type Logged = typeof LoggedSchema.Type;

/** @hime5 fumx-studio.studio.placement.ledger */
export interface Ledger {
  readonly push: (...entries: readonly Logged[]) => number;
}

/** @hime5 fumx-studio.studio.placement.label */
export interface Label {
  readonly name?: string;
  readonly midi?: number;
}

/** @hime5 fumx-studio.studio.placement.sample-info */
export interface SampleInfo {
  readonly key?: number;
  readonly midi?: number;
  readonly group?: string;
}
