import { WorkerEntrypoint } from "cloudflare:workers";

import type { GitHubAppEnv } from "#/credential/index.ts";

import { sloppediaResponse } from "./github-token.ts";

export class SloppediaGitHub extends WorkerEntrypoint<GitHubAppEnv> {
  public override fetch(): Promise<Response> {
    return sloppediaResponse(this.env);
  }
}
