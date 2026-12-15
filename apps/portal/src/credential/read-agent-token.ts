import { Access, Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";

/**
 * @hime5 portal.credential.read-agent-token.agent-token
 * @stability experimental
 */
export const AgentToken = Schema.Struct({ clientId: Schema.String, clientSecret: Schema.String });

/** @stability experimental */
export class ReadAgentToken extends Query.Service<ReadAgentToken>()({
  access: Access.owner,
  success: AgentToken,
  error: PortalFailed,
  ...FRESH,
}) {}
