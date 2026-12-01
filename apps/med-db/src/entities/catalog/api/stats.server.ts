import { max } from "drizzle-orm";
import { Array as Arr, Effect, Option, pipe } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import { part, person, song, video } from "#/shared/db/index.ts";

const NONE = 0;

export const getStats = Effect.all(
  {
    songs: fromCatalog((db) => db.$count(song)),
    videos: fromCatalog((db) => db.$count(video)),
    parts: fromCatalog((db) => db.$count(part)),
    people: fromCatalog((db) => db.$count(person)),
  },
  { concurrency: "unbounded" },
).pipe(Effect.withSpan("catalog.stats"));

const lastOf = (rows: readonly Readonly<{ last: number | null }>[]): number =>
  pipe(
    Arr.head(rows),
    Option.flatMap(({ last }) => Option.fromNullOr(last)),
    Option.getOrElse(() => NONE),
  );

const lastVideoId = fromCatalog((db) => db.select({ last: max(video.id) }).from(video)).pipe(
  Effect.map(lastOf),
);

const lastSongId = fromCatalog((db) => db.select({ last: max(song.id) }).from(song)).pipe(
  Effect.map(lastOf),
);

export const getLastIds = Effect.all(
  { lastVideoId, lastSongId },
  { concurrency: "unbounded" },
).pipe(Effect.withSpan("catalog.last-ids"));
