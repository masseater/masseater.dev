import { ownerAccess, queryService } from "@r_masseater/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { LifePage } from "#/watashi/life-item.ts";

/** @stability experimental */
export class ReadRecords extends queryService<ReadRecords>()({
  access: ownerAccess(),
  args: { keyword: Schema.optional(Schema.String) },
  success: LifePage,
  error: PortalFailed,
  ...FRESH,
}) {}
