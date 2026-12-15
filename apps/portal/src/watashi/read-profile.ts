import { Access, Query } from "@masseater.dev/plover";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { Profile } from "#/watashi/profile.ts";

/** @stability experimental */
export class ReadProfile extends Query.Service<ReadProfile>()({
  access: Access.owner,
  success: Profile,
  error: PortalFailed,
  ...FRESH,
}) {}
