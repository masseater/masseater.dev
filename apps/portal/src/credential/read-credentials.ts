import { CredentialStateSchema } from "@masseater.dev/portal-protocol";
import { ownerAccess, queryService } from "@r_masseater/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";

/** @hime5 portal.read-credentials.most-credentials */
const MOST_CREDENTIALS = 200;

/** @stability experimental */
export class ReadCredentials extends queryService<ReadCredentials>()({
  access: ownerAccess(),
  success: Schema.Array(CredentialStateSchema),
  maxItems: MOST_CREDENTIALS,
  error: PortalFailed,
  ...FRESH,
}) {}
