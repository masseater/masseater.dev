import { Array as Arr, Effect, Option, pipe } from "effect";
import { Hex } from "effect/encoding";

export type Published = Readonly<{ path: string; body: string; contentType: string }>;

export type StoredPage = Readonly<{
  customMetadata?: Readonly<Record<string, string>> | undefined;
}>;

export type PutOptions = Readonly<{
  httpMetadata: Readonly<{ contentType: string; cacheControl: string }>;
  customMetadata: Readonly<Record<string, string>>;
}>;

export type PageStore = Readonly<{
  head: (key: string) => Promise<StoredPage | null>;
  get: (key: string) => Promise<Readonly<{ text: () => Promise<string> }> | null>;
  put: (key: string, body: string, options: PutOptions) => Promise<unknown>;
  delete: (key: string) => Promise<void>;
}>;

export type Written = Readonly<{ written: number; unchanged: number; removed: number }>;

const CACHE_CONTROL = "public, max-age=60";

const DIGEST_KEY = "sha256";

const CONCURRENCY = 20;

const digestOf = (body: string): Effect.Effect<string> =>
  Effect.promise(() => crypto.subtle.digest("SHA-256", new TextEncoder().encode(body))).pipe(
    Effect.map((hash) => Hex.encode(new Uint8Array(hash))),
  );

const storedDigest = (bucket: PageStore, path: string): Effect.Effect<Option.Option<string>> =>
  Effect.promise(() => bucket.head(path)).pipe(
    Effect.map((found) =>
      pipe(
        Option.fromNullishOr(found),
        Option.flatMap((object) => Option.fromNullishOr(object.customMetadata)),
        Option.flatMap((metadata) => Option.fromNullishOr(metadata[DIGEST_KEY])),
      ),
    ),
  );

const putChanged = Effect.fn("publish.bucket.put")(function* putChanged(
  bucket: PageStore,
  object: Published,
) {
  const [digest, stored] = yield* Effect.all(
    [digestOf(object.body), storedDigest(bucket, object.path)],
    { concurrency: "unbounded" },
  );
  if (Option.contains(stored, digest)) {
    return false;
  }
  yield* Effect.promise(() =>
    bucket.put(object.path, object.body, {
      httpMetadata: { contentType: object.contentType, cacheControl: CACHE_CONTROL },
      customMetadata: { [DIGEST_KEY]: digest },
    }),
  );
  return true;
});

const putIfChanged =
  (bucket: PageStore) =>
  (object: Published): Effect.Effect<boolean> =>
    putChanged(bucket, object);

export const writeObjects = Effect.fn("publish.bucket.write")(function* writeObjects(
  bucket: PageStore,
  objects: readonly Published[],
  removed: readonly string[],
) {
  const changes = yield* Effect.forEach(objects, putIfChanged(bucket), {
    concurrency: CONCURRENCY,
  });
  yield* Effect.forEach(removed, (key) => Effect.promise(() => bucket.delete(key)), {
    concurrency: CONCURRENCY,
    discard: true,
  });
  const written = pipe(changes, Arr.filter(Boolean)).length;
  return {
    written,
    unchanged: changes.length - written,
    removed: removed.length,
  } satisfies Written;
});

export const readText = Effect.fn("publish.bucket.read")(function* readText(
  bucket: Pick<PageStore, "get">,
  path: string,
) {
  const found = yield* Effect.promise(() => bucket.get(path));
  return yield* Option.match(Option.fromNullishOr(found), {
    onNone: () => Effect.succeedNone,
    onSome: (object) => Effect.promise(() => object.text()).pipe(Effect.asSome),
  });
});
