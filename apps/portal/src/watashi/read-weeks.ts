import { ownerAccess, queryService } from "@r_masseater/plover";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { MemoViews } from "#/watashi/memo.ts";

/** @stability experimental */
export class ReadWeeks extends queryService<ReadWeeks>()({
  access: ownerAccess(),
  success: MemoViews,
  error: PortalFailed,
  ...FRESH,
}) {}
