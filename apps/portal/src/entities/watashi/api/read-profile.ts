import { Query } from "@effect/ui";

import { Profile } from "#/entities/watashi/model/profile.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadProfile extends Query.Service<ReadProfile>()("watashi/ReadProfile", {
  success: Profile,
  error: PortalFailed,
  ...FRESH,
}) {}
