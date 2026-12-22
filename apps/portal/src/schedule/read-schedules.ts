import { ScheduleViewSchema } from "@masseater.dev/portal-protocol";
import { ownerAccess, queryService } from "@r_masseater/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";

/** @hime5 portal.read-schedules.most-schedules */
const MOST_SCHEDULES = 200;

/** @stability experimental */
export class ReadSchedules extends queryService<ReadSchedules>()({
  access: ownerAccess(),
  success: Schema.Array(ScheduleViewSchema),
  maxItems: MOST_SCHEDULES,
  error: PortalFailed,
  ...FRESH,
}) {}
