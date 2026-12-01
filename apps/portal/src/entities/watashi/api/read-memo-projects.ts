import { Query } from "@masseater.dev/plover";

import { MemoProjects } from "#/entities/watashi/model/memo.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadMemoProjects extends Query.Service<ReadMemoProjects>()({
  success: MemoProjects,
  error: PortalFailed,
  ...FRESH,
}) {}
