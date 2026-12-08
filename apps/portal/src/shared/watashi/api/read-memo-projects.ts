import { Query } from "@masseater.dev/plover";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";
import { MemoProjects } from "#/shared/watashi/model/memo.ts";

/** @stability experimental */
export class ReadMemoProjects extends Query.Service<ReadMemoProjects>()({
  success: MemoProjects,
  error: PortalFailed,
  ...FRESH,
}) {}
