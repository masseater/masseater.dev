import { Query } from "@masseater.dev/plover";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";
import { Sessions } from "#/shared/watashi/model/session.ts";

/** @stability experimental */
export class ReadSessions extends Query.Service<ReadSessions>()({
  success: Sessions,
  error: PortalFailed,
  ...FRESH,
}) {}
