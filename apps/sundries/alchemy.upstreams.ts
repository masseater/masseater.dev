import { Vectorize, Workers } from "@alchemy.run/cloudflare";
import type {
  AccessOAuthRpc,
  AgentGitHubRpc,
  ClaudeRoutineRpc,
  SloppediaGitHubRpc,
  TailnetRpc,
} from "@masseater.dev/repositories/credential-broker";
import { ownerStack } from "@r_masseater/cloudflare-site/owner-stack";
import { Effect } from "effect";

/** @hime5 sundries.alchemy.upstreams.prod */
const PROD = "prod";

/** @hime5 sundries.alchemy.upstreams.upstreams */
export const upstreams = Effect.gen(function* upstreams() {
  const holder = yield* ownerStack;
  const SLIDE_INDEX = yield* Vectorize.Index.ref("DeckSearchIndex", holder);
  const broker = yield* Workers.Worker.ref("CredentialBroker", {
    stack: "masseater-dev-credential-broker",
    stage: PROD,
  });
  const webAnalyticsToken = yield* Workers.Worker.ref("WebAnalyticsToken", {
    stack: "masseater-dev",
    stage: PROD,
  });
  return {
    SLIDE_INDEX,
    SLOPPEDIA_GITHUB: Workers.WorkerEntrypoint<SloppediaGitHubRpc>(broker, "SloppediaGitHub"),
    ACCESS_OAUTH: Workers.WorkerEntrypoint<AccessOAuthRpc>(broker, "AccessOAuth"),
    AGENT_GITHUB: Workers.WorkerEntrypoint<AgentGitHubRpc>(broker, "AgentGitHub"),
    CLAUDE_ROUTINE: Workers.WorkerEntrypoint<ClaudeRoutineRpc>(broker, "ClaudeRoutine"),
    WEB_ANALYTICS_TOKEN: Workers.WorkerEntrypoint(webAnalyticsToken),
    TAILNET: Workers.WorkerEntrypoint<TailnetRpc>(broker, "Tailnet"),
  };
});
