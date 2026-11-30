import { Query } from "@effect/ui";

import { Sessions } from "#/entities/watashi/model/session.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadSessions extends Query.Service<ReadSessions>()("watashi/ReadSessions", {
  success: Sessions,
  error: PortalFailed,
  ...FRESH,
}) {}
