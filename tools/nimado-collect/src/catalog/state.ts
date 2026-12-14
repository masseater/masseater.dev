import { inSqliteStore } from "@r_masseater/node-repo/sqlite-store";
import type { StoreUse } from "@r_masseater/node-repo/sqlite-store";
import { DateTime, Effect, Option, Path, String as Str, pipe } from "effect";
import { KeyValueStore } from "effect/persistence";

import { Catalog } from "./catalog.ts";
import type { CatalogValue } from "./catalog.ts";
import { ViewState } from "./view-state.ts";
import type { ViewStateValue } from "./view-state.ts";

/** @hime5 nimado-collect.state.jst-offset-hours */
const JST_OFFSET_HOURS = 9;

/** @hime5 nimado-collect.state.date-start */
const DATE_START = 0;

/** @hime5 nimado-collect.state.date-length */
const DATE_LENGTH = 10;

/** @hime5 nimado-collect.state.first-page */
const FIRST_PAGE = 0;

/** @hime5 nimado-collect.state.today */
export const TODAY = 0;

/** @hime5 nimado-collect.state.catalog-file */
export const CATALOG_FILE = "catalog.db";

/** @hime5 nimado-collect.state.nico-file */
export const NICO_FILE = "nico.db";

/** @hime5 nimado-collect.state.youtube-file */
export const YOUTUBE_FILE = "youtube.db";

/** @hime5 nimado-collect.state.key */
const KEY = "state";

export const jstDate = (offsetDays: number): Effect.Effect<string> =>
  DateTime.now.pipe(
    Effect.map((now) =>
      pipe(
        now,
        DateTime.add({ hours: JST_OFFSET_HOURS, days: offsetDays }),
        DateTime.formatIso,
        Str.slice(DATE_START, DATE_LENGTH),
      ),
    ),
  );

const inStore = Effect.fn("state.store")(function* inStoreOf<Value, Failure>(
  { state, file }: Readonly<{ state: string; file: string }>,
  use: StoreUse<Value, Failure>,
) {
  const path = yield* Path.Path;
  return yield* inSqliteStore({ file: path.join(state, file) }, use);
});

const emptyCatalog = (since: string): CatalogValue => ({
  crawl: { next: Option.some(FIRST_PAGE), since },
  songs: [],
});

/** @internal */
export const loadCatalog = Effect.fn("state.catalog.load")(function* loadCatalogFrom(
  state: string,
) {
  const now = yield* DateTime.now;
  const stored = yield* inStore({ state, file: CATALOG_FILE }, (store) =>
    KeyValueStore.toSchemaStore(store, Catalog).get(KEY),
  );
  return Option.getOrElse(stored, () => now.pipe(DateTime.formatIso, emptyCatalog));
});

/** @internal */
export const saveCatalog = Effect.fn("state.catalog.save")(function* saveCatalogTo({
  state,
  catalog,
}: Readonly<{ state: string; catalog: CatalogValue }>) {
  yield* inStore({ state, file: CATALOG_FILE }, (store) =>
    KeyValueStore.toSchemaStore(store, Catalog).set(KEY, catalog),
  );
});

/** @internal */
export const loadViews = Effect.fn("state.views.load")(function* loadViewsFrom({
  state,
  file,
}: Readonly<{ state: string; file: string }>) {
  const stored = yield* inStore({ state, file }, (store) =>
    KeyValueStore.toSchemaStore(store, ViewState).get(KEY),
  );
  return Option.getOrElse(stored, (): ViewStateValue => ({}));
});

/** @internal */
export const saveViews = Effect.fn("state.views.save")(function* saveViewsTo({
  state,
  file,
  value,
}: Readonly<{ state: string; file: string; value: ViewStateValue }>) {
  yield* inStore({ state, file }, (store) =>
    KeyValueStore.toSchemaStore(store, ViewState).set(KEY, value),
  );
});
