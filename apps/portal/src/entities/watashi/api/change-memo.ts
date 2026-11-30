import { Command } from "@effect/ui";

import { MemoChange, Written } from "#/entities/watashi/model/memo-input.ts";
import { PortalFailed } from "#/shared/api/index.ts";

import { ReadMemoProjects } from "./read-memo-projects.ts";
import { ReadMemo } from "./read-memo.ts";
import { ReadMemos } from "./read-memos.ts";
import { ReadWeeks } from "./read-weeks.ts";

/** @stability experimental */
export class ChangeMemo extends Command.Service<ChangeMemo>()("watashi/ChangeMemo", {
  args: { change: MemoChange },
  success: Written,
  error: PortalFailed,
  invalidates: () => [ReadMemo, ReadMemos, ReadMemoProjects, ReadWeeks],
}) {}
