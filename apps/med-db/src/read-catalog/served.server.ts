import { Effect } from "effect";

import { CatalogData } from "#/catalog/index.server.ts";

/** @hime5 med-db.served.server.by-id */
export type ById = Readonly<{ id: number }>;

export const served = <Args, Found>(
  read: (args: Args) => Effect.Effect<Found, never, CatalogData>,
): Effect.Effect<(args: Args) => Effect.Effect<Found>, never, CatalogData> =>
  Effect.gen(function* withCatalog() {
    const catalog = yield* CatalogData;
    return (args: Args): Effect.Effect<Found> =>
      read(args).pipe(Effect.provideService(CatalogData, catalog));
  });
