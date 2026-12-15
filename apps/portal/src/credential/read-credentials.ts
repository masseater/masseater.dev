import { Access, Query } from "@masseater.dev/plover";
import { CredentialStateSchema } from "@masseater.dev/portal-protocol";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";

/** @hime5 portal.read-credentials.most-credentials */
const MOST_CREDENTIALS = 200;

/** @stability experimental */
export class ReadCredentials extends Query.Service<ReadCredentials>()({
  access: Access.owner,
  success: Schema.Array(CredentialStateSchema),
  maxItems: MOST_CREDENTIALS,
  error: PortalFailed,
  ...FRESH,
}) {}
