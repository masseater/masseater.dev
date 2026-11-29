import { Schema } from "effect";

export const PlacedSchema = Schema.Struct({
  key: Schema.String,
  bar: Schema.Int,
  shift: Schema.Int,
});

export const StackSchema = Schema.Struct({
  songs: Schema.Array(PlacedSchema),
  bars: Schema.Int,
  clash: Schema.Int,
  chordAgree: Schema.Finite,
  chords: Schema.String,
  hot: Schema.Finite,
  hotEach: Schema.Array(Schema.Finite),
  score: Schema.Finite,
});

export const EdgeSchema = Schema.Struct({
  key: Schema.String,
  bar: Schema.Int,
});

export const JoinSchema = Schema.Struct({
  from: EdgeSchema,
  to: EdgeSchema,
  shift: Schema.Int,
  chordMove: Schema.Int,
  keyFit: Schema.Finite,
  leap: Schema.Int,
  hot: Schema.Finite,
  hotEach: Schema.Array(Schema.Finite),
  score: Schema.Finite,
});

export const HotPartSchema = Schema.Struct({
  bar: Schema.Int,
  bars: Schema.Int,
  heat: Schema.Finite,
});

export type Placed = typeof PlacedSchema.Type;

export type Stack = typeof StackSchema.Type;

export type Edge = typeof EdgeSchema.Type;

export type Join = typeof JoinSchema.Type;

export type HotPart = typeof HotPartSchema.Type;
