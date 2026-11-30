import { Query } from "@effect/ui";
import { Schema } from "effect";

import { LifePage } from "#/entities/watashi/model/life-item.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadRecords extends Query.Service<ReadRecords>()("watashi/ReadRecords", {
  args: { keyword: Schema.optional(Schema.String) },
  success: LifePage,
  error: PortalFailed,
  ...FRESH,
}) {}
