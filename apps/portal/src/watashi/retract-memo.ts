import { commandService, confirmationSchema, ownerAccess, verbatim } from "@r_masseater/plover";

import { PortalFailed } from "#/api/index.ts";
import { messages } from "#/config/index.ts";
import { MemoRetract, Written } from "#/watashi/memo-input.ts";

import { ReadMemoProjects } from "./read-memo-projects.ts";
import { ReadMemo } from "./read-memo.ts";
import { ReadMemos } from "./read-memos.ts";
import { ReadWeeks } from "./read-weeks.ts";

/** @stability experimental */
export class RetractMemo extends commandService<RetractMemo>()({
  access: ownerAccess(),
  impact: "destructive",
  args: { ...MemoRetract.fields, confirmation: confirmationSchema() },
  success: Written,
  error: PortalFailed,
  invalidates: () => [ReadMemo, ReadMemos, ReadMemoProjects, ReadWeeks],
  optimistic: false,
  notice: { success: () => messages.text("memoRetracted"), failure: ({ text }) => verbatim(text) },
}) {}
