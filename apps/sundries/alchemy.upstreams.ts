import { Vectorize, Workers } from "@alchemy.run/cloudflare";
import { ownerStack } from "@masseater.dev/owner-stack";
import type {
  AccessOAuth,
  AgentGitHub,
  SloppediaGitHub,
  Tailnet,
} from "@masseater.dev/repositories/credential-broker";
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
    SLOPPEDIA_GITHUB: Workers.WorkerEntrypoint<SloppediaGitHub>(broker, "SloppediaGitHub"),
    ACCESS_OAUTH: Workers.WorkerEntrypoint<AccessOAuth>(broker, "AccessOAuth"),
    AGENT_GITHUB: Workers.WorkerEntrypoint<AgentGitHub>(broker, "AgentGitHub"),
    WEB_ANALYTICS_TOKEN: Workers.WorkerEntrypoint(webAnalyticsToken),
    TAILNET: Workers.WorkerEntrypoint<Tailnet>(broker, "Tailnet"),
  };
});
