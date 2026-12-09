import { Schema } from "effect";

import { EdgeSchema, PlacedSchema } from "#/candidate/index.ts";

/** @hime5 nembrook.docs.join-kinds */
export const JOIN_KINDS = ["cut", "stack", "borrow", "modulate"] as const;

/** @hime5 nembrook.project.docs.project-schema */
export const ProjectSchema = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  bpm: Schema.Finite,
  layers: Schema.Int.pipe(Schema.optionalKey),
  songs: Schema.String.pipe(Schema.Array, Schema.optionalKey),
});

/** @hime5 nembrook.project.docs.block-schema */
export const BlockSchema = Schema.Struct({
  id: Schema.String,
  layer: Schema.Int,
  song: Schema.String,
  srcBar: Schema.Int,
  bars: Schema.Int,
  at: Schema.Int,
  shift: Schema.Int,
  from: Schema.String.pipe(Schema.optionalKey),
});

/** @hime5 nembrook.project.docs.join-note-schema */
export const JoinNoteSchema = Schema.Struct({
  id: Schema.String,
  kind: Schema.Literals(JOIN_KINDS),
  memo: Schema.String,
});

/** @hime5 nembrook.docs.idea */
const IDEA = {
  id: Schema.String,
  text: Schema.String,
  created: Schema.String.pipe(Schema.optionalKey),
} as const;

/** @hime5 nembrook.project.docs.text-idea-schema */
export const TextIdeaSchema = Schema.Struct({ ...IDEA, kind: Schema.Literal("text") });

/** @hime5 nembrook.project.docs.stack-idea-schema */
export const StackIdeaSchema = Schema.Struct({
  ...IDEA,
  kind: Schema.Literal("stack"),
  songs: Schema.Array(PlacedSchema),
  bars: Schema.Int,
  clash: Schema.Int,
  chordAgree: Schema.Finite,
  chords: Schema.String,
});

/** @hime5 nembrook.project.docs.join-idea-schema */
export const JoinIdeaSchema = Schema.Struct({
  ...IDEA,
  kind: Schema.Literal("join"),
  from: EdgeSchema,
  to: EdgeSchema,
  shift: Schema.Int,
  chordMove: Schema.Int.pipe(Schema.NullOr),
  keyFit: Schema.Finite,
});

/** @hime5 nembrook.project.docs.idea-schema */
export const IdeaSchema = Schema.Union([TextIdeaSchema, StackIdeaSchema, JoinIdeaSchema]);

/** @hime5 nembrook.project.docs.release-schema */
export const ReleaseSchema = Schema.Struct({
  id: Schema.String,
  version: Schema.String,
  exported: Schema.String,
  audio: Schema.String,
  gates: Schema.String.pipe(Schema.NullOr, Schema.optionalKey),
  lufs: Schema.Finite.pipe(Schema.NullOr, Schema.optionalKey),
  check: Schema.String.pipe(Schema.optionalKey),
  checks: Schema.Struct({ label: Schema.String, value: Schema.String }).pipe(
    Schema.Array,
    Schema.optionalKey,
  ),
});

/** @hime5 nembrook.project.docs.request-schema */
export const RequestSchema = Schema.Struct({
  id: Schema.String,
  kind: Schema.String,
  text: Schema.String,
  state: Schema.String,
  created: Schema.String.pipe(Schema.optionalKey),
  sent: Schema.Boolean.pipe(Schema.optionalKey),
  ref: Schema.String.pipe(Schema.optionalKey),
  url: Schema.String.pipe(Schema.optionalKey),
});

/** @hime5 nembrook.project.docs.work-schema */
export const WorkSchema = Schema.Struct({
  blocks: Schema.Array(BlockSchema),
  joins: Schema.Array(JoinNoteSchema),
  ideas: Schema.Array(IdeaSchema),
  releases: Schema.Array(ReleaseSchema),
  requests: Schema.Array(RequestSchema),
});

export type Project = typeof ProjectSchema.Type;

export type Block = typeof BlockSchema.Type;

export type JoinNote = typeof JoinNoteSchema.Type;

export type JoinKind = JoinNote["kind"];

export type Idea = typeof IdeaSchema.Type;

export type Drafted<One> = One extends unknown ? Omit<One, "created" | "id"> : never;

/** @hime5 nembrook.project.docs.idea-draft */
export type IdeaDraft = Drafted<Idea>;

export type StackIdea = typeof StackIdeaSchema.Type;

export type JoinIdea = typeof JoinIdeaSchema.Type;

export type Release = typeof ReleaseSchema.Type;

export type Request = typeof RequestSchema.Type;

export type Work = typeof WorkSchema.Type;
