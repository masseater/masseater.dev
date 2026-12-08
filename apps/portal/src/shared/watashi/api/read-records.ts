import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";
import { LifePage } from "#/shared/watashi/model/life-item.ts";

/** @stability experimental */
export class ReadRecords extends Query.Service<ReadRecords>()({
  args: { keyword: Schema.optional(Schema.String) },
  success: LifePage,
  error: PortalFailed,
  ...FRESH,
}) {}
