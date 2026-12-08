import { Query } from "@masseater.dev/plover";
import { CredentialStateSchema } from "@masseater.dev/portal-protocol";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";

/** @stability experimental */
export class ReadCredentials extends Query.Service<ReadCredentials>()({
  success: Schema.Array(CredentialStateSchema),
  error: PortalFailed,
  ...FRESH,
}) {}
