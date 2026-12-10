import { Schema } from "effect";

import { Revisions } from "#/watashi/memo-input.ts";
import { Memo } from "#/watashi/memo.ts";

/**
 * @hime5 portal.watashi.memo-detail.memo-detail-schema
 * @stability experimental
 */
export const MemoDetailSchema = Schema.Struct({
  memo: Schema.Array(Memo),
  revisions: Revisions.fields.revisions,
});
