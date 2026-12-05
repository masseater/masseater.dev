import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import { copyAssets } from "./assets.server.ts";
import type { AssetStore } from "./assets.server.ts";
import { readText, writeObjects } from "./bucket.server.ts";
import type { PageStore, Published } from "./bucket.server.ts";
import { queueDependents, queueEverything, settleBatch, takeBatch } from "./queue.server.ts";
import type { Batch } from "./queue.server.ts";
import { renderEntity } from "./render-entity.server.ts";
import { renderPage } from "./render-page.server.ts";
import type { PageServer, RenderFailed } from "./render-page.server.ts";

const BATCH_LIMIT = 60;

const RENDER_CONCURRENCY = 10;

const TEMPLATE_MARKER = "meta/template";

const HOME_PATH = "/";

const LIST_PATHS = ["/videos", "/songs", "/people"] as const;

const SHELL_TAG = /<(?:script|link)\b[^>]*>/gu;

const ROBOTS_PATH = "/robots.txt";

const PLAIN_TEXT = "text/plain; charset=utf-8";

export type PublishOptions = Readonly<{
  bucket: PageStore & AssetStore;
  web: PageServer;
}>;

const markerOf = (home: Published): string =>
  pipe(
    Arr.fromIterable(Str.matchAll(SHELL_TAG)(home.body)),
    Arr.map(([tag]) => tag),
    Arr.dedupe,
    Arr.join("\n"),
  );

const renderLists = ({ web }: PublishOptions): Effect.Effect<readonly Published[], RenderFailed> =>
  Effect.forEach(LIST_PATHS, (path) => renderPage(web, path), { concurrency: "unbounded" });

const NO_LISTS: readonly Published[] = [];

type Round = Readonly<{
  batch: Batch;
  home: Published;
  refreshed: boolean;
}>;

const listsFor = Effect.fn("publish.lists")(function* listsFor(
  options: PublishOptions,
  { batch, refreshed }: Round,
) {
  if (refreshed || Arr.isReadonlyArrayNonEmpty(batch.expanding)) {
    return yield* renderLists(options);
  }
  return NO_LISTS;
});

const refreshTemplate = Effect.fn("publish.template")(function* refreshTemplate(
  { bucket, web }: PublishOptions,
  home: Published,
) {
  const marker = markerOf(home);
  const stored = yield* readText(bucket, TEMPLATE_MARKER);
  if (Option.contains(stored, marker)) {
    return false;
  }
  yield* queueEverything();
  const robots = yield* renderPage(web, ROBOTS_PATH);
  yield* writeObjects(
    bucket,
    [
      { ...robots, contentType: PLAIN_TEXT },
      { path: TEMPLATE_MARKER, body: marker, contentType: "text/plain" },
    ],
    [],
  );
  return true;
});

const NOTHING_WRITTEN = { entities: 0, dependents: 0, written: 0, unchanged: 0, removed: 0 };

const publishBatch = Effect.fn("publish.batch")(function* publishBatch(
  options: PublishOptions,
  round: Round,
) {
  const { batch, home } = round;
  const lists = yield* listsFor(options, round);
  const dependents = yield* queueDependents(batch);
  const rendered = yield* Effect.forEach(batch.keys, renderEntity(options.web), {
    concurrency: RENDER_CONCURRENCY,
  });
  const objects = pipe(
    rendered,
    Arr.flatMap((entity) => entity.objects),
  );
  const removed = pipe(
    rendered,
    Arr.flatMap((entity) => entity.removed),
  );
  const written = yield* writeObjects(options.bucket, [...objects, home, ...lists], removed);
  yield* settleBatch(batch);
  return { entities: batch.keys.length, dependents, ...written };
});

export const publishCatalog = Effect.fn("publish.catalog")(function* publishCatalog(
  options: PublishOptions,
) {
  const home = yield* renderPage(options.web, HOME_PATH);
  const assets = yield* copyAssets(options, markerOf(home));
  const refreshed = yield* refreshTemplate(options, home);
  const batch = yield* takeBatch(BATCH_LIMIT);
  if (Arr.isReadonlyArrayEmpty(batch.texts)) {
    return { refreshed, assets, ...NOTHING_WRITTEN };
  }
  const summary = yield* publishBatch(options, { batch, home, refreshed });
  return { refreshed, assets, ...summary };
});
