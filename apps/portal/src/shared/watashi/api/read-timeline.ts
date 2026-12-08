import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";
import { TimelineEntrySchema } from "#/shared/watashi/model/timeline.ts";

/** @stability experimental */
export class ReadTimeline extends Query.Service<ReadTimeline>()({
  success: Schema.Array(TimelineEntrySchema),
  error: PortalFailed,
  ...FRESH,
}) {}
