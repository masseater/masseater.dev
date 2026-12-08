import { Query } from "@masseater.dev/plover";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";
import { Profile } from "#/shared/watashi/model/profile.ts";

/** @stability experimental */
export class ReadProfile extends Query.Service<ReadProfile>()({
  success: Profile,
  error: PortalFailed,
  ...FRESH,
}) {}
