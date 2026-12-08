import { Schema } from "effect";

import { Revisions } from "#/shared/watashi/model/memo-input.ts";
import { Memo } from "#/shared/watashi/model/memo.ts";

/** @stability experimental */
export const MemoDetailSchema = Schema.Struct({
  memo: Schema.Array(Memo),
  revisions: Revisions.fields.revisions,
});

/** @stability experimental */
