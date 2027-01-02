import { commandService, ownerAccess, verbatim } from "@r_masseater/plover";

import { PortalFailed } from "#/api/index.ts";
import { messages } from "#/config/index.ts";
import { MemoRestore, Written } from "#/watashi/memo-input.ts";

import { ReadMemoProjects } from "./read-memo-projects.ts";
import { ReadMemo } from "./read-memo.ts";
import { ReadMemos } from "./read-memos.ts";
import { ReadWeeks } from "./read-weeks.ts";

/** @stability experimental */
export class RestoreMemo extends commandService<RestoreMemo>()({
  access: ownerAccess(),
  impact: "reversible",
  args: MemoRestore.fields,
  success: Written,
  error: PortalFailed,
  invalidates: () => [ReadMemo, ReadMemos, ReadMemoProjects, ReadWeeks],
  optimistic: false,
  notice: { success: () => messages.text("memoRestored"), failure: ({ text }) => verbatim(text) },
}) {}
