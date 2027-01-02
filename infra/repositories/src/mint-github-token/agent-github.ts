import { WorkerEntrypoint } from "cloudflare:workers";
import { Effect } from "effect";

import type { GitHubAppEnv } from "#/credential/index.ts";

import type { AgentToken, AgentTokenRequest } from "./agent-token.ts";
import { mintAgentToken } from "./github-token.ts";

/** @hime5 repositories.agent-github.agent-git-hub-rpc */
export interface AgentGitHubRpc extends Rpc.WorkerEntrypointBranded {
  token: (request: AgentTokenRequest) => Promise<AgentToken>;
}

export class AgentGitHub extends WorkerEntrypoint<GitHubAppEnv> implements AgentGitHubRpc {
  public token(request: AgentTokenRequest): Promise<AgentToken> {
    return Effect.runPromise(mintAgentToken({ env: this.env, request }));
  }
}
