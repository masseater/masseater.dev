import { ownerAccess, commandService } from "@r_masseater/plover";

import { PortalFailed } from "#/api/index.ts";
import { MemoChange, Written } from "#/watashi/memo-input.ts";

import { ReadMemoProjects } from "./read-memo-projects.ts";
import { ReadMemo } from "./read-memo.ts";
import { ReadMemos } from "./read-memos.ts";
import { ReadWeeks } from "./read-weeks.ts";

/** @stability experimental */
export class ChangeMemo extends commandService<ChangeMemo>()({
  access: ownerAccess(),
  impact: "reversible",
  args: { change: MemoChange },
  success: Written,
  error: PortalFailed,
  invalidates: () => [ReadMemo, ReadMemos, ReadMemoProjects, ReadWeeks],
}) {}
