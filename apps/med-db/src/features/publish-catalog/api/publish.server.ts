import { Array as Arr, Effect, Option, pipe } from "effect";

import { homeMeta } from "#/entities/catalog/index.ts";
import { pageHtml } from "#/features/publish-catalog/lib/page-html.ts";
import type { PageSettings } from "#/features/publish-catalog/lib/page-html.ts";

import { readText, writeObjects } from "./bucket.server.ts";
import type { PageStore } from "./bucket.server.ts";
import { queueDependents, queueEverything, settleBatch, takeBatch } from "./queue.server.ts";
import type { Batch } from "./queue.server.ts";
import { renderEntity } from "./render-entity.server.ts";
import { renderLists } from "./render-lists.server.ts";
import { staticPages } from "./static-pages.server.ts";

const BATCH_LIMIT = 60;

const RENDER_CONCURRENCY = 10;

const TEMPLATE_MARKER = "meta/template";

export type PublishOptions = Readonly<{
  bucket: PageStore;
  settings: PageSettings;
}>;

const markerOf = (settings: PageSettings): string => pageHtml(settings)(homeMeta);

const refreshTemplate = Effect.fn("publish.template")(function* refreshTemplate({
  bucket,
  settings,
}: PublishOptions) {
  const marker = markerOf(settings);
  const stored = yield* readText(bucket, TEMPLATE_MARKER);
  if (Option.contains(stored, marker)) {
    return false;
  }
  yield* queueEverything();
  yield* writeObjects(
    bucket,
    [...staticPages(settings), { path: TEMPLATE_MARKER, body: marker, contentType: "text/plain" }],
    [],
  );
  return true;
});

const NOTHING_WRITTEN = { entities: 0, dependents: 0, written: 0, unchanged: 0, removed: 0 };

const publishBatch = Effect.fn("publish.batch")(function* publishBatch(
  options: PublishOptions,
  batch: Batch,
) {
  const dependents = yield* queueDependents(batch);
  const rendered = yield* Effect.forEach(batch.keys, renderEntity(options.settings), {
    concurrency: RENDER_CONCURRENCY,
  });
  const lists = yield* renderLists;
  const objects = pipe(
    rendered,
    Arr.flatMap((entity) => entity.objects),
  );
  const removed = pipe(
    rendered,
    Arr.flatMap((entity) => entity.removed),
  );
  const written = yield* writeObjects(options.bucket, [...objects, ...lists], removed);
  yield* settleBatch(batch);
  return { entities: batch.keys.length, dependents, ...written };
});

export const publishCatalog = Effect.fn("publish.catalog")(function* publishCatalog(
  options: PublishOptions,
) {
  const refreshed = yield* refreshTemplate(options);
  const batch = yield* takeBatch(BATCH_LIMIT);
  if (Arr.isReadonlyArrayEmpty(batch.texts)) {
    return { refreshed, ...NOTHING_WRITTEN };
  }
  const summary = yield* publishBatch(options, batch);
  return { refreshed, ...summary };
});
