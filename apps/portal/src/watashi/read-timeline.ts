import { Access, Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { TimelineEntrySchema } from "#/watashi/timeline.ts";

/** @stability experimental */
export class ReadTimeline extends Query.Service<ReadTimeline>()({
  access: Access.owner,
  success: Schema.Array(TimelineEntrySchema),
  error: PortalFailed,
  ...FRESH,
}) {}
