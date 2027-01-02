import type { McpServer } from "@modelcontextprotocol/server";
import { flow } from "effect";

import { registerAccessTokenTools } from "./access-token-tools.ts";
import type { AccessTokens } from "./access-token-tools.ts";
import { registerGitHubTokenTools } from "./github-token-tools.ts";
import type { GitHubTokens } from "./github-token-tools.ts";
import { registerRoutineTools } from "./routine-tools.ts";
import type { ClaudeRoutine } from "./routine-tools.ts";
import { registerTailnetTools } from "./tailnet-tools.ts";
import type { Tailnet } from "./tailnet-tools.ts";

/** @hime5 sundries.broker-credentials.broker-tools.broker-bindings */
export type BrokerBindings = Readonly<{
  ACCESS_OAUTH: AccessTokens;
  AGENT_GITHUB: GitHubTokens;
  CLAUDE_ROUTINE: ClaudeRoutine;
  TAILNET: Tailnet;
}>;

export const registerBrokerTools = (bindings: BrokerBindings): ((server: McpServer) => McpServer) =>
  flow(
    registerAccessTokenTools(bindings.ACCESS_OAUTH),
    registerGitHubTokenTools(bindings.AGENT_GITHUB),
    registerRoutineTools(bindings.CLAUDE_ROUTINE),
    registerTailnetTools(bindings.TAILNET),
  );
