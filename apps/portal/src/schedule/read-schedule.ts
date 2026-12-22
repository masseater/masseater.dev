import { ScheduleDetailSchema } from "@masseater.dev/portal-protocol";
import { ownerAccess, queryService } from "@r_masseater/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";

/** @stability experimental */
export class ReadSchedule extends queryService<ReadSchedule>()({
  access: ownerAccess(),
  args: { id: Schema.String },
  success: Schema.NullOr(ScheduleDetailSchema),
  error: PortalFailed,
  ...FRESH,
}) {}
