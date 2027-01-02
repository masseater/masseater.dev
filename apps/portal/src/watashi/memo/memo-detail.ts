import { Schema } from "effect";

import { Revisions } from "./memo-revisions.ts";
import { Memo } from "./memo.ts";

/**
 * @hime5 portal.watashi.memo-detail.memo-detail-schema
 * @stability experimental
 */
export const MemoDetailSchema = Schema.Struct({
  memo: Schema.Array(Memo),
  revisions: Revisions.fields.revisions,
});
