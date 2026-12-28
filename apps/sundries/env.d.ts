import type {
  AccessOAuthRpc,
  AgentGitHubRpc,
  ClaudeRoutineRpc,
  SloppediaGitHubRpc,
  TailnetRpc,
} from "@masseater.dev/repositories/credential-broker";

import type { WorkerEnv } from "./alchemy.run.ts";

type BoundEnv = Omit<
  WorkerEnv,
  | "SLIDE_INDEX"
  | "SLOPPEDIA_GITHUB"
  | "ACCESS_OAUTH"
  | "AGENT_GITHUB"
  | "CLAUDE_ROUTINE"
  | "TAILNET"
> &
  Readonly<{
    SLIDE_INDEX: VectorizeIndex;
    SLOPPEDIA_GITHUB: Service<SloppediaGitHubRpc>;
    ACCESS_OAUTH: Service<AccessOAuthRpc>;
    AGENT_GITHUB: Service<AgentGitHubRpc>;
    CLAUDE_ROUTINE: Service<ClaudeRoutineRpc>;
    TAILNET: Service<TailnetRpc>;
  }>;

declare module "cloudflare:workers" {
  namespace Cloudflare {
    interface Env extends BoundEnv {}
  }
}
