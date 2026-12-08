import { Query } from "@masseater.dev/plover";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";
import { MemoViews } from "#/shared/watashi/model/memo.ts";

/** @stability experimental */
export class ReadWeeks extends Query.Service<ReadWeeks>()({
  success: MemoViews,
  error: PortalFailed,
  ...FRESH,
}) {}
