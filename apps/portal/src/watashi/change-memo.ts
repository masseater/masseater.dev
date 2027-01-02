import { commandService, ownerAccess, verbatim } from "@r_masseater/plover";

import { PortalFailed } from "#/api/index.ts";
import { messages } from "#/config/index.ts";
import { MemoEdit, Written } from "#/watashi/memo-input.ts";

import { ReadMemoProjects } from "./read-memo-projects.ts";
import { ReadMemo } from "./read-memo.ts";
import { ReadMemos } from "./read-memos.ts";
import { ReadWeeks } from "./read-weeks.ts";

/** @stability experimental */
export class ChangeMemo extends commandService<ChangeMemo>()({
  access: ownerAccess(),
  impact: "reversible",
  args: MemoEdit.fields,
  success: Written,
  error: PortalFailed,
  invalidates: () => [ReadMemo, ReadMemos, ReadMemoProjects, ReadWeeks],
  optimistic: false,
  notice: { success: () => messages.text("memoSaved"), failure: ({ text }) => verbatim(text) },
}) {}
