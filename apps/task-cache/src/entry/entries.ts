import { and, asc, desc, eq, gt, inArray, isNotNull, isNull, lt, lte, or, sum } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { Array as Arr, Effect, Number as Num, Option, pipe } from "effect";
import { Base64 } from "effect/encoding";

import { byteLength, joined } from "#/bytes.ts";
import { inBucket, queried } from "#/cache-store.ts";
import type { CacheStore, StoredObject } from "#/cache-store.ts";
import { Limits } from "#/config/index.ts";
import { entries } from "#/entry/entries.table.ts";
import { StoreFailed, storeFailed } from "#/store-failed.ts";

import { fromBase64 } from "./base64.ts";

export type Entry = typeof entries.$inferSelect;

/** @hime5 task-cache.entries.incoming */
export interface Incoming {
  readonly namespace: string;
  readonly key: string;
  readonly value: Uint8Array;
  readonly blob: Option.Option<readonly Uint8Array[]>;
  readonly createdAt: number;
}

/** @hime5 task-cache.entries.blob */
export interface Blob {
  readonly body: ReadableStream;
  readonly length: number;
}

/** @hime5 task-cache.entries.removal-batch */
const REMOVAL_BATCH = 90;

/** @hime5 task-cache.entries.nothing */
const NOTHING = 0;

/** @hime5 task-cache.entries.no-chunks */
const NO_CHUNKS: readonly Uint8Array[] = [];

/** @hime5 task-cache.entries.sized */
const sized = {
  id: entries.id,
  namespace: entries.namespace,
  valueBytes: entries.valueBytes,
  blobBytes: entries.blobBytes,
  inline: isNotNull(entries.value).mapWith(Boolean),
};

/** @hime5 task-cache.entries.sized-entry */
export interface Sized {
  readonly id: number;
  readonly namespace: string;
  readonly valueBytes: number;
  readonly blobBytes: number | null;
  readonly inline: boolean;
}

const objectOf = (entry: Pick<Entry, "id" | "namespace">): string =>
  `${entry.namespace}/${entry.id}`;

const blobBytesOf = (entry: Pick<Entry, "blobBytes">): Option.Option<number> =>
  Option.fromNullishOr(entry.blobBytes);

export const inlineBytesOf = (entry: Pick<Sized, "inline" | "valueBytes">): number => {
  if (entry.inline) {
    return entry.valueBytes;
  }
  return NOTHING;
};

export const objectBytesOf = (entry: Sized): number => {
  const blob = Option.getOrElse(blobBytesOf(entry), () => NOTHING);
  if (entry.inline) {
    return blob;
  }
  return blob + entry.valueBytes;
};

export const isInline = (entry: Pick<Entry, "value">): boolean =>
  Option.isSome(Option.fromNullishOr(entry.value));

export const blobIdOf = (entry: Pick<Entry, "blobBytes" | "id" | "key">): Option.Option<string> =>
  pipe(
    blobBytesOf(entry),
    Option.map(() => `${String(entry.id)}-${entry.key}`),
  );

export const entriesOf = (
  ids: readonly number[],
): Effect.Effect<readonly Entry[], StoreFailed, CacheStore> =>
  queried((db) =>
    db
      .select()
      .from(entries)
      .where(inArray(entries.id, [...ids]))
      .orderBy(desc(entries.id)),
  );

export const newestIds = Effect.fn(function* newestIds(namespace: string, key: string) {
  const { entriesPerKey } = yield* Limits;
  const rows = yield* queried((db) =>
    db
      .select({ id: entries.id })
      .from(entries)
      .where(and(eq(entries.namespace, namespace), eq(entries.key, key)))
      .orderBy(desc(entries.id))
      .limit(entriesPerKey),
  );
  return pipe(
    rows,
    Arr.map((row) => row.id),
  );
});

/** @hime5 task-cache.entries.blob-ref */
export type BlobRef = Readonly<{ id: number; key: string }>;

export const entryOf = Effect.fn(function* entryOf(namespace: string, { id, key }: BlobRef) {
  const found = yield* queried((db) =>
    db
      .select()
      .from(entries)
      .where(and(eq(entries.namespace, namespace), eq(entries.id, id), eq(entries.key, key))),
  );
  return Arr.head(found);
});

const objectRange = (
  object: string,
  range: Readonly<{ offset: number; length: number }>,
): Effect.Effect<Option.Option<StoredObject>, StoreFailed, CacheStore> =>
  inBucket((bucket) => bucket.get(object, { range })).pipe(Effect.map(Option.fromNullishOr));

const storedValue = Effect.fn(function* storedValue(entry: Entry) {
  const found = yield* objectRange(objectOf(entry), { offset: NOTHING, length: entry.valueBytes });
  if (Option.isNone(found)) {
    return Option.none<Uint8Array>();
  }
  const buffer = yield* Effect.tryPromise({
    try: () => found.value.arrayBuffer(),
    catch: storeFailed,
  });
  return Option.some(new Uint8Array(buffer));
});

export const valueOf = (
  entry: Entry,
): Effect.Effect<Option.Option<Uint8Array>, StoreFailed, CacheStore> =>
  Option.match(Option.fromNullishOr(entry.value), {
    onNone: () => storedValue(entry),
    onSome: (text) => fromBase64(text).pipe(Effect.asSome),
  });

const blobOffset = (entry: Entry): number => {
  if (isInline(entry)) {
    return NOTHING;
  }
  return entry.valueBytes;
};

export const blobOf = Effect.fn(function* blobOf(entry: Entry) {
  const length = blobBytesOf(entry);
  if (Option.isNone(length)) {
    return Option.none<Blob>();
  }
  const found = yield* objectRange(objectOf(entry), {
    offset: blobOffset(entry),
    length: length.value,
  });
  return pipe(
    found,
    Option.map((object): Blob => ({ body: object.body, length: length.value })),
  );
});

const objectFor = (incoming: Incoming, inline: boolean): Option.Option<Uint8Array<ArrayBuffer>> => {
  if (inline) {
    return pipe(incoming.blob, Option.map(joined));
  }
  const blob = Option.getOrElse(incoming.blob, () => NO_CHUNKS);
  return Option.some(joined([incoming.value, ...blob]));
};

const inlineValue = (incoming: Incoming, inline: boolean): Option.Option<string> =>
  pipe(
    Option.some(incoming.value),
    Option.filter(() => inline),
    Option.map(Base64.encode),
  );

export const remove = Effect.fn(function* remove(
  victims: readonly Pick<Sized, "id" | "namespace">[],
) {
  if (!Arr.isReadonlyArrayNonEmpty(victims)) {
    return;
  }
  const objects = pipe(victims, Arr.map(objectOf));
  const ids = pipe(
    victims,
    Arr.map((victim) => victim.id),
  );
  yield* inBucket((bucket) => bucket.delete(objects));
  yield* queried((db) => db.delete(entries).where(inArray(entries.id, ids)));
});

const insert = Effect.fn(function* insert(incoming: Incoming, inline: boolean) {
  const rows = yield* queried((db) =>
    db
      .insert(entries)
      .values({
        namespace: incoming.namespace,
        key: incoming.key,
        value: pipe(inlineValue(incoming, inline), Option.getOrNull),
        valueBytes: incoming.value.length,
        blobBytes: pipe(incoming.blob, Option.map(byteLength), Option.getOrNull),
        createdAt: incoming.createdAt,
      })
      .returning(),
  );
  return yield* Arr.match(rows, {
    onEmpty: () => Effect.fail(StoreFailed.make({ message: "entry row missing" })),
    onNonEmpty: ([saved]) => Effect.succeed(saved),
  });
});

export const save = Effect.fn(function* save(incoming: Incoming) {
  const { inlineValueBytes } = yield* Limits;
  const inline = incoming.value.length <= inlineValueBytes;
  const saved = yield* insert(incoming, inline);
  const content = objectFor(incoming, inline);
  if (Option.isSome(content)) {
    yield* inBucket((bucket) => bucket.put(objectOf(saved), content.value)).pipe(
      Effect.tapError(() => Effect.ignore(remove([saved]))),
    );
  }
  return saved;
});

export const dropOverflow = Effect.fn(function* dropOverflow(namespace: string, key: string) {
  const { entriesPerKey } = yield* Limits;
  const overflow = yield* queried((db) =>
    db
      .select(sized)
      .from(entries)
      .where(and(eq(entries.namespace, namespace), eq(entries.key, key)))
      .orderBy(desc(entries.id))
      .limit(REMOVAL_BATCH)
      .offset(entriesPerKey),
  );
  yield* remove(overflow);
});

export const olderThan = (
  cutoff: number,
): Effect.Effect<readonly Sized[], StoreFailed, CacheStore> =>
  queried((db) =>
    db
      .select(sized)
      .from(entries)
      .where(lt(entries.createdAt, cutoff))
      .orderBy(asc(entries.createdAt), asc(entries.id))
      .limit(REMOVAL_BATCH),
  );

type Holding = ReturnType<typeof or>;

const oldestWhere = (holding: Holding): Effect.Effect<readonly Sized[], StoreFailed, CacheStore> =>
  queried((db) =>
    db.select(sized).from(entries).where(holding).orderBy(asc(entries.id)).limit(REMOVAL_BATCH),
  );

/** @hime5 task-cache.entries.oldest-inline */
export const oldestInline = oldestWhere(isNotNull(entries.value));

/** @hime5 task-cache.entries.oldest-in-objects */
export const oldestInObjects = oldestWhere(or(isNull(entries.value), isNotNull(entries.blobBytes)));

const totalOf = (
  column: typeof entries.valueBytes | typeof entries.blobBytes,
  holding: SQL,
): Effect.Effect<number, StoreFailed, CacheStore> =>
  queried((db) =>
    db
      .select({ total: sum(column).mapWith(Number) })
      .from(entries)
      .where(holding),
  ).pipe(
    Effect.map(Arr.head),
    Effect.map(Option.flatMapNullishOr((row) => row.total)),
    Effect.map(Option.getOrElse(() => NOTHING)),
  );

export const inlineBytes = (
  inlineValueBytes: number,
): Effect.Effect<number, StoreFailed, CacheStore> =>
  totalOf(entries.valueBytes, lte(entries.valueBytes, inlineValueBytes));

export const objectBytes = (
  inlineValueBytes: number,
): Effect.Effect<number, StoreFailed, CacheStore> =>
  Effect.all(
    [
      totalOf(entries.valueBytes, gt(entries.valueBytes, inlineValueBytes)),
      totalOf(entries.blobBytes, isNotNull(entries.blobBytes)),
    ],
    { concurrency: 1 },
  ).pipe(Effect.map(Num.sumAll));

/** @hime5 task-cache.entries.removed-at-once */
export const REMOVED_AT_ONCE = REMOVAL_BATCH;
