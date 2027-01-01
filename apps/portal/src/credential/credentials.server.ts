import { Effect, Redacted } from "effect";

import { attempt, served } from "#/api/index.server.ts";

import { ReadAgentToken } from "./read-agent-token.ts";
import { ReadClaudeAccounts } from "./read-claude-accounts.ts";
import { ReadCredentials } from "./read-credentials.ts";
import { RegisterClaudeRoutine } from "./register-claude-routine.ts";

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

/**
 * @hime5 portal.credentials.server.read-claude-accounts-live
 * @stability experimental
 */
export const ReadClaudeAccountsLive = ReadClaudeAccounts.toLayer(
  served(() => attempt(({ CLAUDE_ROUTINE }) => CLAUDE_ROUTINE.accounts())),
);

/** @hime5 portal.credentials.server.routine */
type Routine = Readonly<{ account: string; triggerId: string; token: Redacted.Redacted }>;

/**
 * @hime5 portal.credentials.server.register-claude-routine-live
 * @stability experimental
 */
export const RegisterClaudeRoutineLive = RegisterClaudeRoutine.toLayer(
  served(({ account, triggerId, token }: Routine) =>
    attempt(({ CLAUDE_ROUTINE }) =>
      CLAUDE_ROUTINE.register({ account, triggerId, token: Redacted.value(token) }),
    ),
  ),
);
