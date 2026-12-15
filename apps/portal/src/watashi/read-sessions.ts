import { Access, Query } from "@masseater.dev/plover";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { Sessions } from "#/watashi/session.ts";

/** @stability experimental */
export class ReadSessions extends Query.Service<ReadSessions>()({
  access: Access.owner,
  success: Sessions,
  error: PortalFailed,
  ...FRESH,
}) {}
