import { Access, Command, Confirmation } from "@masseater.dev/plover";

import { PortalFailed } from "#/api/index.ts";
import { MemoRetract, Written } from "#/watashi/memo-input.ts";

import { ReadMemoProjects } from "./read-memo-projects.ts";
import { ReadMemo } from "./read-memo.ts";
import { ReadMemos } from "./read-memos.ts";
import { ReadWeeks } from "./read-weeks.ts";

/** @stability experimental */
export class RetractMemo extends Command.Service<RetractMemo>()({
  access: Access.owner,
  impact: "destructive",
  args: { retract: MemoRetract, confirmation: Confirmation },
  success: Written,
  error: PortalFailed,
  invalidates: () => [ReadMemo, ReadMemos, ReadMemoProjects, ReadWeeks],
}) {}
