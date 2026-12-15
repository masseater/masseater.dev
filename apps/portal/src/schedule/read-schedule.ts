import { Access, Query } from "@masseater.dev/plover";
import { ScheduleDetailSchema } from "@masseater.dev/portal-protocol";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";

/** @stability experimental */
export class ReadSchedule extends Query.Service<ReadSchedule>()({
  access: Access.owner,
  args: { id: Schema.String },
  success: Schema.NullOr(ScheduleDetailSchema),
  error: PortalFailed,
  ...FRESH,
}) {}
