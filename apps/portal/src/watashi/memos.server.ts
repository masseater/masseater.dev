import { rpcBody, served } from "#/api/index.server.ts";
import { MemoList, MemoProjects, MemoViews } from "#/watashi/memo.ts";

import { memosInput } from "./inputs.ts";
import { ReadMemoProjects } from "./read-memo-projects.ts";
import { ReadMemo } from "./read-memo.ts";
import { ReadMemos } from "./read-memos.ts";
import { ReadWeeks } from "./read-weeks.ts";
import { memoDetail } from "./watashi-reads.server.ts";

/** @hime5 portal.memos.server.weekly */
const WEEKLY = { prefix: "weekly-" } as const;

/**
 * @hime5 portal.memos.server.read-memos-live
 * @stability experimental
 */
export const ReadMemosLive = ReadMemos.toLayer(
  served((search: Readonly<{ project?: string | undefined; keyword?: string | undefined }>) =>
    rpcBody({ schema: MemoList, call: ({ WATASHI }) => WATASHI.memoryRead(memosInput(search)) }),
  ),
);

/**
 * @hime5 portal.memos.server.read-memo-projects-live
 * @stability experimental
 */
export const ReadMemoProjectsLive = ReadMemoProjects.toLayer(
  served(() => rpcBody({ schema: MemoProjects, call: ({ WATASHI }) => WATASHI.memoryProjects() })),
);

/**
 * @hime5 portal.memos.server.read-memo-live
 * @stability experimental
 */
export const ReadMemoLive = ReadMemo.toLayer(served(memoDetail));

/**
 * @hime5 portal.memos.server.read-weeks-live
 * @stability experimental
 */
export const ReadWeeksLive = ReadWeeks.toLayer(
  served(() => rpcBody({ schema: MemoViews, call: ({ WATASHI }) => WATASHI.memoryViews(WEEKLY) })),
);
