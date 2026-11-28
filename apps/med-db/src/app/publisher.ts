import { runner } from "@r_masseater/workers-tracing/effect";
import { Effect, Layer, Option } from "effect";

import { publishCatalog } from "#/features/publish-catalog/index.server.ts";
import { FULL_REFRESH_CRON, SEARCH_INDEX_ORIGIN } from "#/shared/config/index.ts";
import type { PublisherEnv } from "#/shared/config/index.ts";
import { CatalogDb, catalogDbOf } from "#/shared/db/index.server.ts";

const published = (env: PublisherEnv, cron: string): Promise<void> => {
  const run = runner(Layer.succeed(CatalogDb)(catalogDbOf(env.DB)));
  return run(
    publishCatalog({
      bucket: env.PAGES,
      settings: { beaconToken: env.CF_BEACON_TOKEN, indexable: Option.isSome(SEARCH_INDEX_ORIGIN) },
      everything: cron === FULL_REFRESH_CRON,
    }).pipe(
      Effect.tap((summary) => Effect.logInfo("published", summary)),
      Effect.asVoid,
    ),
  );
};

export default {
  scheduled: (controller: ScheduledController, env: PublisherEnv): Promise<void> =>
    published(env, controller.cron),
} satisfies ExportedHandler<PublisherEnv>;
