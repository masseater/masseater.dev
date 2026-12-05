import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";

import { readText } from "./bucket.server.ts";
import type { PageStore } from "./bucket.server.ts";
import { requestOf } from "./render-page.server.ts";
import type { PageServer } from "./render-page.server.ts";

const ASSET_URL = /\/assets\/[^"'()\s]+/gu;

const STYLESHEET = ".css";

const ASSETS_MARKER = "meta/assets";

const LISTED_PREFIX = "assets/";

const COPY_LIMIT = 200;

const COPY_CONCURRENCY = 10;

const IMMUTABLE = "public, max-age=31536000, immutable";

const OCTET_STREAM = "application/octet-stream";

const PLAIN_TEXT = "text/plain";

const NO_STORE = "no-store";

const LEADING_SLASH = 1;

const NOTHING_COPIED = 0;

export type AssetStore = Readonly<{
  get: PageStore["get"];
  list: (options: Readonly<{ prefix: string; cursor?: string }>) => Promise<
    Readonly<{
      objects: readonly Readonly<{ key: string }>[];
      truncated: boolean;
      cursor?: string;
    }>
  >;
  put: (
    key: string,
    body: ArrayBuffer | string,
    options: Readonly<{ httpMetadata: Readonly<{ contentType: string; cacheControl: string }> }>,
  ) => Promise<unknown>;
}>;

export type AssetOptions = Readonly<{ bucket: AssetStore; web: PageServer }>;

const taggedError = Schema.TaggedError;

export class AssetFailed extends taggedError<AssetFailed, { readonly brand: unique symbol }>()(
  "AssetFailed",
  { path: Schema.String, status: Schema.Int },
) {}

export const assetPaths = (text: string): readonly string[] =>
  pipe(
    Arr.fromIterable(Str.matchAll(ASSET_URL)(text)),
    Arr.map(([path]) => path),
    Arr.dedupe,
  );

const fetched = Effect.fn("publish.assets.fetch")(function* fetched(web: PageServer, path: string) {
  const response = yield* Effect.promise(() => web.fetch(requestOf(path)));
  if (!response.ok) {
    return yield* AssetFailed.make({ path, status: response.status });
  }
  return response;
});

const referencedBy = Effect.fn("publish.assets.referenced")(function* referencedBy(
  web: PageServer,
  path: string,
) {
  if (!Str.endsWith(STYLESHEET)(path)) {
    return [];
  }
  const response = yield* fetched(web, path);
  const css = yield* Effect.promise(() => response.text());
  return assetPaths(css);
});

const listOptions = (
  cursor: Option.Option<string>,
): Readonly<{ prefix: string; cursor?: string }> =>
  Option.match(cursor, {
    onNone: () => ({ prefix: LISTED_PREFIX }),
    onSome: (next) => ({ prefix: LISTED_PREFIX, cursor: next }),
  });

const storedFrom = (
  bucket: AssetStore,
  cursor: Option.Option<string>,
): Effect.Effect<readonly string[]> =>
  Effect.promise(() => bucket.list(listOptions(cursor))).pipe(
    Effect.flatMap((listed) => {
      const keys = pipe(
        listed.objects,
        Arr.map((object) => object.key),
      );
      const next = Option.filter(Option.fromNullishOr(listed.cursor), () => listed.truncated);
      return Option.match(next, {
        onNone: () => Effect.succeed(keys),
        onSome: (found) =>
          storedFrom(bucket, Option.some(found)).pipe(Effect.map((rest) => [...keys, ...rest])),
      });
    }),
  );

const keyOf = (path: string): string => Str.slice(LEADING_SLASH)(path);

const copied = Effect.fn("publish.assets.copy")(function* copied(
  { bucket, web }: AssetOptions,
  path: string,
) {
  const response = yield* fetched(web, path);
  const body = yield* Effect.promise(() => response.arrayBuffer());
  const contentType = pipe(
    Option.fromNullishOr(response.headers.get("content-type")),
    Option.getOrElse(() => OCTET_STREAM),
  );
  yield* Effect.promise(() =>
    bucket.put(keyOf(path), body, { httpMetadata: { contentType, cacheControl: IMMUTABLE } }),
  );
});

const missingAssets = Effect.fn("publish.assets.missing")(function* missingAssets(
  options: AssetOptions,
  marker: string,
) {
  const shell = assetPaths(marker);
  const nested = yield* Effect.forEach(shell, (path) => referencedBy(options.web, path), {
    concurrency: COPY_CONCURRENCY,
  });
  const stored = yield* storedFrom(options.bucket, Option.none());
  const present = new Set(stored);
  return pipe(
    [...shell, ...Arr.flatten(nested)],
    Arr.dedupe,
    Arr.filter((path) => !present.has(keyOf(path))),
  );
});

export const copyAssets = Effect.fn("publish.assets")(function* copyAssets(
  options: AssetOptions,
  marker: string,
) {
  const stored = yield* readText(options.bucket, ASSETS_MARKER);
  if (Option.contains(stored, marker)) {
    return NOTHING_COPIED;
  }
  const missing = yield* missingAssets(options, marker);
  const batch = Arr.take(missing, COPY_LIMIT);
  yield* Effect.forEach(batch, (path) => copied(options, path), {
    concurrency: COPY_CONCURRENCY,
    discard: true,
  });
  if (missing.length <= COPY_LIMIT) {
    yield* Effect.promise(() =>
      options.bucket.put(ASSETS_MARKER, marker, {
        httpMetadata: { contentType: PLAIN_TEXT, cacheControl: NO_STORE },
      }),
    );
  }
  return batch.length;
});
