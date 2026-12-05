import { Context, Effect, Layer } from "effect";

import { catalogOf } from "#/shared/catalog/model/catalog.ts";
import type { Catalog } from "#/shared/catalog/model/catalog.ts";

export class CatalogData extends Context.Service<CatalogData, Effect.Effect<Catalog>>()(
  "med-db/shared/catalog/api/catalog.server/CatalogData",
) {}

const loaded = Effect.promise(() => import("virtual:med-db/catalog")).pipe(
  Effect.map(({ data: files }) => catalogOf(files)),
  Effect.withSpan("catalog.load"),
);

export const catalogLayer: Layer.Layer<CatalogData> = loaded.pipe(
  Effect.cached,
  Layer.effect(CatalogData),
);

export const fromCatalog = <Found>(
  read: (catalog: Catalog) => Found,
): Effect.Effect<Found, never, CatalogData> => CatalogData.pipe(Effect.flatten, Effect.map(read));
