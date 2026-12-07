import { Workers } from "@alchemy.run/cloudflare";
import type { D1, R2 } from "@alchemy.run/cloudflare";
import { JAPAN_PLACEMENT } from "@masseater.dev/cloudflare-account/japan";
import { ownerMcpAccess } from "@masseater.dev/cloudflare-account/owner-access";
import { Effect } from "effect";

import { PREFIX } from "./src/shared/config/app-name.ts";
import { INTAKE_HOST, SITE_HOST, TRAIT_CRON } from "./src/shared/config/index.ts";

type Storage = Readonly<{ DB: D1.Database; CONVERSATIONS: R2.Bucket }>;

export const backgroundWorkers = Effect.fn("backgroundWorkers")(function* backgroundWorkers({
  DB,
  CONVERSATIONS,
}: Storage) {
  yield* Workers.Worker("TraitBuilder", {
    limits: { cpuMs: 2000 },
    name: `${PREFIX}trait-builder`,
    main: "./src/features/build-traits/api/trait-builder.ts",
    logpush: true,
    placement: JAPAN_PLACEMENT,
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
    main: "./src/app/portal/portal.ts",
    logpush: true,
    placement: JAPAN_PLACEMENT,
    workersDev: false,
    env: { DB, CONVERSATIONS, AI: Workers.AI() },
  });
});

export const intakeWorker = Effect.fn("intakeWorker")(function* intakeWorker(site: Workers.Worker) {
  return yield* Workers.Worker("Intake", {
    limits: { cpuMs: 50 },
    name: `${PREFIX}intake`,
    main: "./src/app/intake/intake.ts",
    logpush: true,
    placement: JAPAN_PLACEMENT,
    domain: INTAKE_HOST,
    workersDev: false,
    env: { WATASHI: Workers.WorkerEntrypoint(site) },
  });
});

export const mcpAccess = ownerMcpAccess({
  id: "McpAccess",
  name: `${PREFIX}access`,
  host: SITE_HOST,
  portalServerId: "watashi",
});
