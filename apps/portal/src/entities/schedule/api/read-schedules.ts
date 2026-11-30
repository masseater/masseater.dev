import { Query } from "@effect/ui";
import { ScheduleViewSchema } from "@masseater.dev/portal-protocol";
import { Schema } from "effect";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadSchedules extends Query.Service<ReadSchedules>()("schedule/ReadSchedules", {
  success: Schema.Array(ScheduleViewSchema),
  error: PortalFailed,
  ...FRESH,
}) {}
