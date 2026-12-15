import { Access, Query } from "@masseater.dev/plover";
import { ScheduleViewSchema } from "@masseater.dev/portal-protocol";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";

/** @stability experimental */
export class ReadSchedules extends Query.Service<ReadSchedules>()({
  access: Access.owner,
  success: Schema.Array(ScheduleViewSchema),
  error: PortalFailed,
  ...FRESH,
}) {}
