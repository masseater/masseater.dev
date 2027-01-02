import { Schema } from "effect";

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

export type MemoKeyValue = typeof MemoKey.Type;

export type RevisionValue = typeof Revision.Type;

/** @hime5 portal.watashi.memo-input.memo-key */
export const MemoKey = Schema.Struct({ project: Schema.String, name: Schema.String });
