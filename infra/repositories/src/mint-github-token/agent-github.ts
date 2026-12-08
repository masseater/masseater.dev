import { WorkerEntrypoint } from "cloudflare:workers";

import type { GitHubAppEnv } from "#/credential/index.ts";

import type { AgentToken, AgentTokenRequest } from "./agent-token.ts";
import { mintAgentToken } from "./github-token.ts";

export interface AgentGitHubRpc extends Rpc.WorkerEntrypointBranded {
  token: (request: AgentTokenRequest) => Promise<AgentToken>;
}

export class AgentGitHub extends WorkerEntrypoint<GitHubAppEnv> implements AgentGitHubRpc {
  public token(request: AgentTokenRequest): Promise<AgentToken> {
    return mintAgentToken({ env: this.env, request });
  }
}
