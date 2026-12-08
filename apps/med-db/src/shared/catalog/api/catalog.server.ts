import { Context, Effect, Layer } from "effect";

import { catalogOf } from "#/shared/catalog/model/catalog.ts";
import type { Catalog } from "#/shared/catalog/model/catalog.ts";

export class CatalogData extends Context.Service<CatalogData, Effect.Effect<Catalog>>()(
  "med-db/shared/catalog/api/catalog.server/CatalogData",
) {}

/** @hime5 med-db.catalog.server.loaded */
const loaded = Effect.promise(() => import("virtual:med-db/catalog")).pipe(
  Effect.map(({ data: files }) => catalogOf(files)),
  Effect.withSpan("catalog.load"),
);

/** @hime5 med-db.catalog.server.catalog-layer */
export const catalogLayer: Layer.Layer<CatalogData> = loaded.pipe(
  Effect.cached,
  Layer.effect(CatalogData),
);

export const fromCatalog = <Found>(
  read: (catalog: Catalog) => Found,
): Effect.Effect<Found, never, CatalogData> => CatalogData.pipe(Effect.flatten, Effect.map(read));
