import { MemoView } from "@masseater.dev/watashi-protocol";
import { Schema } from "effect";

import { TimeOut } from "#/show-time/index.ts";

/** @hime5 portal.watashi.memo.memo */
export const Memo = Schema.Struct({
  ref: Schema.String,
  project: Schema.String,
  name: Schema.String,
  description: Schema.String,
  content: Schema.String,
  evidence: Schema.Array(Schema.String),
  view: Schema.optionalKey(MemoView),
  updatedAt: TimeOut,
  retracted: Schema.optionalKey(Schema.Struct({ at: Schema.String, reason: Schema.String })),
});

/** @hime5 portal.watashi.memo.memo-list */
export const MemoList = Schema.Struct({ total: Schema.Int, items: Schema.Array(Memo) });

/** @hime5 portal.watashi.memo.memo-views */
export const MemoViews = Schema.Struct({ items: Schema.Array(Memo) });

/** @hime5 portal.watashi.memo.memo-projects */
export const MemoProjects = Schema.Struct({
  projects: Schema.Array(
    Schema.Struct({ project: Schema.String, memos: Schema.Int, updatedAt: TimeOut }),
  ),
});

export type MemoValue = typeof Memo.Type;

export type ProjectValue = (typeof MemoProjects.Type)["projects"][number];
