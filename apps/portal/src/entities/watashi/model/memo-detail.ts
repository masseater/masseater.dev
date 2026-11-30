import { Schema } from "effect";

import { Revisions } from "#/entities/watashi/model/memo-input.ts";
import { Memo } from "#/entities/watashi/model/memo.ts";

/** @stability experimental */
export const MemoDetailSchema = Schema.Struct({
  memo: Schema.Array(Memo),
  revisions: Revisions.fields.revisions,
});

/** @stability experimental */
export type MemoDetail = typeof MemoDetailSchema.Type;
