import { Query } from "@effect/ui";
import { CredentialStateSchema } from "@masseater.dev/portal-protocol";
import { Schema } from "effect";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadCredentials extends Query.Service<ReadCredentials>()(
  "credential/ReadCredentials",
  { success: Schema.Array(CredentialStateSchema), error: PortalFailed, ...FRESH },
) {}
