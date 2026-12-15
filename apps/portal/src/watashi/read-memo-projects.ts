import { Access, Query } from "@masseater.dev/plover";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { MemoProjects } from "#/watashi/memo.ts";

/** @stability experimental */
export class ReadMemoProjects extends Query.Service<ReadMemoProjects>()({
  access: Access.owner,
  success: MemoProjects,
  error: PortalFailed,
  ...FRESH,
}) {}
