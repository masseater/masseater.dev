import { ownerAccess, queryService } from "@r_masseater/plover";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { MemoProjects } from "#/watashi/memo.ts";

/** @stability experimental */
export class ReadMemoProjects extends queryService<ReadMemoProjects>()({
  access: ownerAccess(),
  success: MemoProjects,
  error: PortalFailed,
  ...FRESH,
}) {}
