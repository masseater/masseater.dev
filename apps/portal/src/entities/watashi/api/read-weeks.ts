import { Query } from "@masseater.dev/plover";

import { MemoViews } from "#/entities/watashi/model/memo.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadWeeks extends Query.Service<ReadWeeks>()({
  success: MemoViews,
  error: PortalFailed,
  ...FRESH,
}) {}
