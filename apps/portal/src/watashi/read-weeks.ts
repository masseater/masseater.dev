import { Access, Query } from "@masseater.dev/plover";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { MemoViews } from "#/watashi/memo.ts";

/** @stability experimental */
export class ReadWeeks extends Query.Service<ReadWeeks>()({
  access: Access.owner,
  success: MemoViews,
  error: PortalFailed,
  ...FRESH,
}) {}
