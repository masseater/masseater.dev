import { Access, Query } from "@masseater.dev/plover";
import { ScheduleViewSchema } from "@masseater.dev/portal-protocol";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";

/** @hime5 portal.read-schedules.most-schedules */
const MOST_SCHEDULES = 200;

/** @stability experimental */
export class ReadSchedules extends Query.Service<ReadSchedules>()({
  access: Access.owner,
  success: Schema.Array(ScheduleViewSchema),
  maxItems: MOST_SCHEDULES,
  error: PortalFailed,
  ...FRESH,
}) {}
