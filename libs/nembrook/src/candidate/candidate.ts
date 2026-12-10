import { Array as Arr, Schema, pipe } from "effect";

/** @hime5 nembrook.candidate.candidate.placed-schema */
export const PlacedSchema = Schema.Struct({
  key: Schema.String,
  bar: Schema.Int,
  shift: Schema.Int,
});

/** @hime5 nembrook.candidate.candidate.stack-schema */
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

/** @hime5 nembrook.candidate.candidate.edge-schema */
export const EdgeSchema = Schema.Struct({
  key: Schema.String,
  bar: Schema.Int,
});

/** @hime5 nembrook.candidate.candidate.join-schema */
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

export type Placed = typeof PlacedSchema.Type;

export type Stack = typeof StackSchema.Type;

export type Edge = typeof EdgeSchema.Type;

export type Join = typeof JoinSchema.Type;

export const stackId = ({ songs }: Pick<Stack, "songs">): string =>
  `s:${pipe(
    songs,
    Arr.map((placed) => `${placed.key}.${placed.bar}.${placed.shift}`),
    Arr.join("+"),
  )}`;

export const joinId = ({ from, to, shift }: Pick<Join, "from" | "shift" | "to">): string =>
  `j:${from.key}.${from.bar}>${to.key}.${to.bar}.${shift}`;
