import { Query } from "@effect/ui";
import { Schema } from "effect";

import { TimelineEntrySchema } from "#/entities/watashi/model/timeline.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadTimeline extends Query.Service<ReadTimeline>()("watashi/ReadTimeline", {
  success: Schema.Array(TimelineEntrySchema),
  error: PortalFailed,
  ...FRESH,
}) {}
