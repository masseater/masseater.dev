import { Effect } from "effect";

import { attempt, served } from "#/api/index.server.ts";

import { ReadAgentToken } from "./read-agent-token.ts";
import { ReadCredentials } from "./read-credentials.ts";

/**
 * @hime5 portal.credentials.server.read-credentials-live
 * @stability experimental
 */
export const ReadCredentialsLive = ReadCredentials.toLayer(
  served(() => attempt(({ CREDENTIALS }) => CREDENTIALS.list())),
);

/**
 * @hime5 portal.credentials.server.read-agent-token-live
 * @stability experimental
 */
export const ReadAgentTokenLive = ReadAgentToken.toLayer(
  served(() =>
    Effect.all(
      {
        clientId: attempt(({ MCP_ACCESS_CLIENT_ID }) => MCP_ACCESS_CLIENT_ID.get()),
        clientSecret: attempt(({ MCP_ACCESS_CLIENT_SECRET }) => MCP_ACCESS_CLIENT_SECRET.get()),
      },
      { concurrency: "unbounded" },
    ),
  ),
);
