import { Query } from "@effect/ui";

import { MemoProjects } from "#/entities/watashi/model/memo.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadMemoProjects extends Query.Service<ReadMemoProjects>()(
  "watashi/ReadMemoProjects",
  { success: MemoProjects, error: PortalFailed, ...FRESH },
) {}
