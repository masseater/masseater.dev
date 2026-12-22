import { Workers } from "@alchemy.run/cloudflare";
import type { D1, R2 } from "@alchemy.run/cloudflare";
import { japanPlacement } from "@r_masseater/cloudflare-site/japan";
import { ownerMcpAccess } from "@r_masseater/cloudflare-site/owner-access";
import { Effect } from "effect";

import { PREFIX } from "./src/app-name.ts";
import { SITE_HOST, TRAIT_CRON } from "./src/config/index.ts";

/** @hime5 watashi-mcp.alchemy.workers.storage */
export type Storage = Readonly<{ DB: D1.Database; CONVERSATIONS: R2.Bucket }>;

export const backgroundWorkers = Effect.fn(function* backgroundWorkers({
  DB,
  CONVERSATIONS,
}: Storage) {
  yield* Workers.Worker("TraitBuilder", {
    limits: { cpuMs: 2000 },
    name: `${PREFIX}trait-builder`,
    main: "./src/build-traits/trait-builder.ts",
    logpush: true,
    placement: japanPlacement(),
    workersDev: false,
    crons: [TRAIT_CRON],
    env: {
      DB,
      CONVERSATIONS,
      AI: Workers.AI(),
      TRAIT_BUILDER: Workers.DurableObject("TraitBuilder"),
    },
  });
  return yield* Workers.Worker("Portal", {
    limits: { cpuMs: 400 },
    name: `${PREFIX}portal`,
    main: "./src/portal/portal.ts",
    logpush: true,
    placement: japanPlacement(),
    workersDev: false,
    env: { DB, CONVERSATIONS, AI: Workers.AI() },
  });
});

/** @hime5 watashi-mcp.alchemy.workers.mcp-access */
export const mcpAccess = ownerMcpAccess({
  id: "McpAccess",
  name: `${PREFIX}access`,
  host: SITE_HOST,
  portalServerId: "watashi",
  serviceToken: true,
});
