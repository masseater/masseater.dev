import type {
  AccessOAuthRpc,
  AgentGitHubRpc,
  SloppediaGitHubRpc,
  TailnetRpc,
} from "@masseater.dev/repositories/credential-broker";

import type { WorkerEnv } from "./alchemy.run.ts";

type BoundEnv = Omit<
  WorkerEnv,
  "SLIDE_INDEX" | "SLOPPEDIA_GITHUB" | "ACCESS_OAUTH" | "AGENT_GITHUB" | "TAILNET"
> &
  Readonly<{
    SLIDE_INDEX: VectorizeIndex;
    SLOPPEDIA_GITHUB: Service<SloppediaGitHubRpc>;
    ACCESS_OAUTH: Service<AccessOAuthRpc>;
    AGENT_GITHUB: Service<AgentGitHubRpc>;
    TAILNET: Service<TailnetRpc>;
  }>;

declare module "cloudflare:workers" {
  namespace Cloudflare {
    interface Env extends BoundEnv {}
  }
}
