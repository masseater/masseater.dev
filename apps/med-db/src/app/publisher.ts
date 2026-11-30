import { runner } from "@r_masseater/masseater-utils/workers-tracing/effect";
import { Effect, Layer, Option } from "effect";

import { publishCatalog } from "#/features/publish-catalog/index.server.ts";
import { SEARCH_INDEX_ORIGIN } from "#/shared/config/index.ts";
import type { PublisherEnv } from "#/shared/config/index.ts";
import { CatalogDb, catalogDbOf } from "#/shared/db/index.server.ts";

const published = (env: PublisherEnv): Promise<void> => {
  const run = runner(Layer.succeed(CatalogDb)(catalogDbOf(env.DB)));
  return run(
    publishCatalog({
      bucket: env.PAGES,
      settings: { beaconToken: env.CF_BEACON_TOKEN, indexable: Option.isSome(SEARCH_INDEX_ORIGIN) },
    }).pipe(
      Effect.tap((summary) => Effect.logInfo("published", summary)),
      Effect.asVoid,
    ),
  );
};

export default {
  scheduled: (_controller: ScheduledController, env: PublisherEnv): Promise<void> => published(env),
} satisfies ExportedHandler<PublisherEnv>;
