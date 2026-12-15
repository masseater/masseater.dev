import { Schema } from "effect";

/** @hime5 portal.watashi.memo-input.memo-key */
export const MemoKey = Schema.Struct({ project: Schema.String, name: Schema.String });

/** @hime5 portal.watashi.memo-input.memo-edit */
const MemoEdit = Schema.Struct({
  project: Schema.String,
  name: Schema.String,
  description: Schema.NonEmptyString,
  content: Schema.NonEmptyString,
});

/** @hime5 portal.watashi.memo-input.memo-retract */
export const MemoRetract = Schema.Struct({
  project: Schema.String,
  name: Schema.String,
  retract: Schema.Literal(true),
  reason: Schema.NonEmptyString,
});

/** @hime5 portal.watashi.memo-input.memo-restore */
const MemoRestore = Schema.Struct({
  project: Schema.String,
  name: Schema.String,
  restoreTo: Schema.Int,
});

/** @hime5 portal.watashi.memo-input.memo-change */
export const MemoChange = Schema.Union([MemoEdit, MemoRestore]);

/** @hime5 portal.watashi.memo-input.revision */
const Revision = Schema.Struct({
  rev: Schema.Int,
  op: Schema.String,
  actor: Schema.String,
  at: Schema.Struct({ utc: Schema.String, jst: Schema.String }),
  body: Schema.Struct({
    description: Schema.optionalKey(Schema.String),
    content: Schema.optionalKey(Schema.String),
  }),
});

/** @hime5 portal.watashi.memo-input.revisions */
export const Revisions = Schema.Struct({ ref: Schema.String, revisions: Schema.Array(Revision) });

/** @hime5 portal.watashi.memo-input.written */
export const Written = Schema.Struct({ written: Schema.Array(Schema.String) });

export type MemoKeyValue = typeof MemoKey.Type;

export type MemoChangeValue = typeof MemoChange.Type;

export type MemoRetractValue = typeof MemoRetract.Type;

export type RevisionValue = typeof Revision.Type;
