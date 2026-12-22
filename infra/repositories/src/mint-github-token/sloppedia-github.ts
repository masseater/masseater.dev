import { WorkerEntrypoint } from "cloudflare:workers";

import type { GitHubAppEnv } from "#/credential/index.ts";

import { sloppediaResponse } from "./github-token.ts";

/** @hime5 repositories.sloppedia-github.sloppedia-github-rpc */
export interface SloppediaGitHubRpc extends Rpc.WorkerEntrypointBranded {
  fetch: () => Promise<Response>;
}

export class SloppediaGitHub extends WorkerEntrypoint<GitHubAppEnv> implements SloppediaGitHubRpc {
  public override fetch(): Promise<Response> {
    return sloppediaResponse(this.env);
  }
}
