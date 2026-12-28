import { D1 } from "@alchemy.run/cloudflare";
import { japanDatabaseHint, japanPlacement } from "@r_masseater/cloudflare-site/japan";
import { ownerMcpAccess } from "@r_masseater/cloudflare-site/owner-access";
import { sampledStackProps } from "@r_masseater/cloudflare-site/traced-providers";
import { holon } from "@r_masseater/holon";
import { RemovalPolicy, Stack, makeRandom, renamedFrom } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, PREFIX, requireAppPrefix } from "./src/app-name.ts";
import { SERVER_NAME, SITE_HOST, WAKE_URL } from "./src/config/index.ts";
import { MIGRATIONS } from "./src/migrations.ts";

/** @hime5 holon-mcp.alchemy.run.sampling */
const SAMPLING = { traceSampleRate: 0.05, logSampleRate: 0.1 };

export default Stack(
  APP_NAME,
  sampledStackProps(SAMPLING),
  Effect.gen(function* stack() {
    const database = yield* D1.Database("ClaudeRequests", {
      name: `${PREFIX}claude-requests`,
      primaryLocationHint: japanDatabaseHint(),
      migrations: MIGRATIONS,
    }).pipe(RemovalPolicy.protect());
    const access = yield* ownerMcpAccess({
      id: "McpAccess",
      name: `${PREFIX}access`,
      host: SITE_HOST,
      portalServerId: SERVER_NAME,
    });
    const secret = yield* makeRandom("WakeSecret");
    const { mcp } = yield* holon({
      name: `${PREFIX}worker`,
      domain: SITE_HOST,
      signIn: { teamDomain: access.ACCESS_TEAM_DOMAIN, audience: access.ACCESS_AUDIENCE },
      wake: { url: WAKE_URL, secret },
      database,
      placement: japanPlacement(),
      logpush: true,
    }).pipe(renamedFrom("Mcp"));
    yield* requireAppPrefix;
    return { mcp };
  }),
);
