import { Access } from "@alchemy.run/cloudflare";
import { ownerMcpAccess } from "@r_masseater/cloudflare-site/owner-access";
import { ownerStack } from "@r_masseater/cloudflare-site/owner-stack";
import { Effect } from "effect";

import { PREFIX } from "./app-name.ts";
import { SITE_HOST } from "./config/index.ts";

/** @hime5 artifacts.sign-in.sign-in */
export const signIn = Effect.gen(function* signIn() {
  const holder = yield* ownerStack;
  const google = yield* Access.IdentityProvider.ref("Google", holder);
  const agents = yield* ownerMcpAccess({
    id: "McpAccess",
    name: `${PREFIX}mcp-access`,
    host: `${SITE_HOST}/mcp`,
    portalServerId: "artifacts",
  });
  return {
    teamDomain: agents.ACCESS_TEAM_DOMAIN,
    identityProviders: [google.identityProviderId],
    agentAudience: agents.ACCESS_AUDIENCE,
  };
});
