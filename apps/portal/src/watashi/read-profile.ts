import { ownerAccess, queryService } from "@r_masseater/plover";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { Profile } from "#/watashi/profile.ts";

/** @stability experimental */
export class ReadProfile extends queryService<ReadProfile>()({
  access: ownerAccess(),
  success: Profile,
  error: PortalFailed,
  ...FRESH,
}) {}
