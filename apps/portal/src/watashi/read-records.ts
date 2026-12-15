import { Access, Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { LifePage } from "#/watashi/life-item.ts";

/** @stability experimental */
export class ReadRecords extends Query.Service<ReadRecords>()({
  access: Access.owner,
  args: { keyword: Schema.optional(Schema.String) },
  success: LifePage,
  error: PortalFailed,
  ...FRESH,
}) {}
