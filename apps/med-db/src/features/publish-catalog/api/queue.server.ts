import { and, asc, desc, eq, inArray, lte, max, min } from "drizzle-orm";
import { Array as Arr, Effect, Option, pipe } from "effect";

import { ENTRY } from "#/entities/catalog/index.ts";
import { keyText, parseKey } from "#/features/publish-catalog/model/entity-key.ts";
import type { EntityKey, EntityKind } from "#/features/publish-catalog/model/entity-key.ts";
import { fromCatalog } from "#/shared/db/index.server.ts";
import type { CatalogDb } from "#/shared/db/index.server.ts";
import { part, partStaff, person, publishQueue, song, video } from "#/shared/db/index.ts";

const D1_MAX_PARAMS = 90;

export type Batch = Readonly<{
  texts: readonly string[];
  keys: readonly EntityKey[];
  expanding: readonly EntityKey[];
  lastId: number;
}>;

const NO_ID = 0;

const DEPENDENT_CONCURRENCY = 10;

type QueueRow = Readonly<{ key: string; expand: boolean | null; lastId: number | null }>;

const keysOf = (rows: readonly QueueRow[]): readonly EntityKey[] =>
  pipe(
    rows,
    Arr.flatMap((row) => Option.toArray(parseKey(row.key))),
  );

const batchOf = (rows: readonly QueueRow[]): Batch => ({
  texts: pipe(
    rows,
    Arr.map((row) => row.key),
  ),
  keys: keysOf(rows),
  expanding: keysOf(
    pipe(
      rows,
      Arr.filter((row) => row.expand === true),
    ),
  ),
  lastId: Math.max(
    NO_ID,
    ...pipe(
      rows,
      Arr.map((row) => row.lastId ?? NO_ID),
    ),
  ),
});

export const takeBatch = Effect.fn("publish.queue.take")(function* takeBatch(limit: number) {
  const rows = yield* fromCatalog((db) =>
    db
      .select({
        key: publishQueue.key,
        expand: max(publishQueue.expand),
        lastId: max(publishQueue.id),
      })
      .from(publishQueue)
      .groupBy(publishQueue.key)
      .orderBy(desc(max(publishQueue.expand)), asc(min(publishQueue.id)))
      .limit(limit),
  );
  return batchOf(rows);
});

export const settleBatch = Effect.fn("publish.queue.settle")(function* settleBatch({
  texts,
  lastId,
}: Batch) {
  yield* Effect.forEach(
    Arr.chunksOf(texts, D1_MAX_PARAMS),
    (chunk) =>
      fromCatalog((db) =>
        db
          .delete(publishQueue)
          .where(and(lte(publishQueue.id, lastId), inArray(publishQueue.key, [...chunk]))),
      ),
    { concurrency: 1, discard: true },
  );
});

const keysFor = (
  kind: EntityKind,
  rows: readonly Readonly<{ id: number }>[],
): readonly EntityKey[] =>
  pipe(
    rows,
    Arr.map((row) => ({ kind, id: row.id })),
  );

const keysOfIds = (kind: EntityKind, found: readonly number[]): readonly EntityKey[] =>
  keysFor(
    kind,
    pipe(
      found,
      Arr.map((id) => ({ id })),
    ),
  );

const QUEUE_COLUMNS = 2;

const allKeys = Effect.all(
  [
    fromCatalog((db) => db.select({ id: video.id }).from(video)),
    fromCatalog((db) => db.select({ id: song.id }).from(song)),
    fromCatalog((db) => db.select({ id: person.id }).from(person)),
  ],
  { concurrency: "unbounded" },
).pipe(
  Effect.map(([videos, songs, people]) => [
    ...keysFor(ENTRY.video, videos),
    ...keysFor(ENTRY.song, songs),
    ...keysFor(ENTRY.person, people),
  ]),
);

const ROWS_PER_INSERT = D1_MAX_PARAMS / QUEUE_COLUMNS;

const INSERTS_PER_BATCH = 50;

const enqueue = Effect.fn("publish.queue.enqueue")(function* enqueue(keys: readonly EntityKey[]) {
  const rows = pipe(
    keys,
    Arr.map((key) => ({ key: keyText(key), expand: false })),
  );
  yield* Effect.forEach(
    pipe(Arr.chunksOf(rows, ROWS_PER_INSERT), Arr.chunksOf(INSERTS_PER_BATCH)),
    (group) =>
      fromCatalog((db) =>
        db.batch(
          pipe(
            group,
            Arr.map((chunk) => db.insert(publishQueue).values([...chunk])),
          ),
        ),
      ),
    { concurrency: 1, discard: true },
  );
});

export const queueEverything = Effect.fn("publish.queue.everything")(function* queueEverything() {
  const keys = yield* allKeys;
  yield* enqueue(keys);
});

const ids = <Row>(rows: readonly Row[], pick: (row: Row) => number | null): readonly number[] =>
  pipe(
    rows,
    Arr.flatMap((row) => Option.toArray(Option.fromNullishOr(pick(row)))),
    Arr.dedupe,
  );

const dependentsOfVideo = Effect.fn("publish.dependents.video")(function* dependentsOfVideo(
  id: number,
) {
  const [parts, quoting, staff] = yield* Effect.all(
    [
      fromCatalog((db) =>
        db
          .select({ songId: part.songId, refVideoId: part.refVideoId })
          .from(part)
          .where(eq(part.videoId, id)),
      ),
      fromCatalog((db) =>
        db.select({ videoId: part.videoId }).from(part).where(eq(part.refVideoId, id)),
      ),
      fromCatalog((db) =>
        db
          .select({ personId: partStaff.personId })
          .from(partStaff)
          .innerJoin(part, eq(part.id, partStaff.partId))
          .where(eq(part.videoId, id)),
      ),
    ],
    { concurrency: "unbounded" },
  );
  return [
    ...keysOfIds(
      ENTRY.song,
      ids(parts, (row) => row.songId),
    ),
    ...keysOfIds(
      ENTRY.video,
      ids(parts, (row) => row.refVideoId),
    ),
    ...keysOfIds(
      ENTRY.video,
      ids(quoting, (row) => row.videoId),
    ),
    ...keysOfIds(
      ENTRY.person,
      ids(staff, (row) => row.personId),
    ),
  ];
});

const dependentsOfSong = Effect.fn("publish.dependents.song")(function* dependentsOfSong(
  id: number,
) {
  const rows = yield* fromCatalog((db) =>
    db.select({ videoId: part.videoId }).from(part).where(eq(part.songId, id)),
  );
  return keysOfIds(
    ENTRY.video,
    ids(rows, (row) => row.videoId),
  );
});

const dependentsOfPerson = Effect.fn("publish.dependents.person")(function* dependentsOfPerson(
  id: number,
) {
  const rows = yield* fromCatalog((db) =>
    db
      .select({ videoId: part.videoId })
      .from(partStaff)
      .innerJoin(part, eq(part.id, partStaff.partId))
      .where(eq(partStaff.personId, id)),
  );
  return keysOfIds(
    ENTRY.video,
    ids(rows, (row) => row.videoId),
  );
});

const DEPENDENTS: Readonly<
  Record<EntityKind, (id: number) => Effect.Effect<readonly EntityKey[], never, CatalogDb>>
> = {
  video: dependentsOfVideo,
  song: dependentsOfSong,
  person: dependentsOfPerson,
};

const dependentsOf = ({
  kind,
  id,
}: EntityKey): Effect.Effect<readonly EntityKey[], never, CatalogDb> => DEPENDENTS[kind](id);

export const queueDependents = Effect.fn("publish.dependents")(function* queueDependents(
  batch: Batch,
) {
  const dependents = yield* Effect.forEach(batch.expanding, dependentsOf, {
    concurrency: DEPENDENT_CONCURRENCY,
  });
  const taken = new Set(batch.texts);
  const queued = pipe(
    dependents.flat(),
    Arr.dedupeWith((left, right) => keyText(left) === keyText(right)),
    Arr.filter((key) => !taken.has(keyText(key))),
  );
  yield* enqueue(queued);
  return queued.length;
});
