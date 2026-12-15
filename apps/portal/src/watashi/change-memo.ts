import { Access, Command } from "@masseater.dev/plover";

import { PortalFailed } from "#/api/index.ts";
import { MemoChange, Written } from "#/watashi/memo-input.ts";

import { ReadMemoProjects } from "./read-memo-projects.ts";
import { ReadMemo } from "./read-memo.ts";
import { ReadMemos } from "./read-memos.ts";
import { ReadWeeks } from "./read-weeks.ts";

/** @stability experimental */
export class ChangeMemo extends Command.Service<ChangeMemo>()({
  access: Access.owner,
  impact: "reversible",
  args: { change: MemoChange },
  success: Written,
  error: PortalFailed,
  invalidates: () => [ReadMemo, ReadMemos, ReadMemoProjects, ReadWeeks],
}) {}
