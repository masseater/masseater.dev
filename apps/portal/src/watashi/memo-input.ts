import { lineSchema, linesSchema } from "@r_masseater/plover";
import { Schema } from "effect";

/** @hime5 portal.watashi.memo-input.memo-key */
export const MemoKey = Schema.Struct({ project: Schema.String, name: Schema.String });

/** @hime5 portal.watashi.memo-input.name-length */
const NAME_LENGTH = 500;

/** @hime5 portal.watashi.memo-input.summary-length */
const SUMMARY_LENGTH = 10_000;

/** @hime5 portal.watashi.memo-input.content-length */
const CONTENT_LENGTH = 500_000;

/** @hime5 portal.watashi.memo-input.named */
const named = {
  project: lineSchema({ max: NAME_LENGTH }),
  name: lineSchema({ max: NAME_LENGTH }),
};

/** @hime5 portal.watashi.memo-input.memo-edit */
export const MemoEdit = Schema.Struct({
  ...named,
  description: linesSchema({ max: SUMMARY_LENGTH }),
  content: linesSchema({ max: CONTENT_LENGTH }),
});

/** @hime5 portal.watashi.memo-input.memo-retract */
export const MemoRetract = Schema.Struct({
  ...named,
  reason: lineSchema({ max: SUMMARY_LENGTH }),
});

/** @hime5 portal.watashi.memo-input.memo-restore */
export const MemoRestore = Schema.Struct({ ...named, restoreTo: Schema.Int });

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

export type MemoEditValue = typeof MemoEdit.Type;

export type MemoRestoreValue = typeof MemoRestore.Type;

export type MemoRetractValue = typeof MemoRetract.Type;

export type RevisionValue = typeof Revision.Type;
