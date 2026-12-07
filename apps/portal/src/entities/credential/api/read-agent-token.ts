import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export const AgentToken = Schema.Struct({ clientId: Schema.String, clientSecret: Schema.String });

/** @stability experimental */
export class ReadAgentToken extends Query.Service<ReadAgentToken>()({
  success: AgentToken,
  error: PortalFailed,
  ...FRESH,
}) {}
