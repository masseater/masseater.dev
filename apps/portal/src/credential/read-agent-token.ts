import { ownerAccess, queryService } from "@r_masseater/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";

/**
 * @hime5 portal.credential.read-agent-token.agent-token
 * @stability experimental
 */
export const AgentToken = Schema.Struct({ clientId: Schema.String, clientSecret: Schema.String });

/** @stability experimental */
export class ReadAgentToken extends queryService<ReadAgentToken>()({
  access: ownerAccess(),
  success: AgentToken,
  error: PortalFailed,
  ...FRESH,
}) {}
