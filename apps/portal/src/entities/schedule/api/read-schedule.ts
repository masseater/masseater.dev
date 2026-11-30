import { Query } from "@effect/ui";
import { ScheduleDetailSchema } from "@masseater.dev/portal-protocol";
import { Schema } from "effect";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadSchedule extends Query.Service<ReadSchedule>()("schedule/ReadSchedule", {
  args: { id: Schema.String },
  success: Schema.NullOr(ScheduleDetailSchema),
  error: PortalFailed,
  ...FRESH,
}) {}
