import { and, eq, isNotNull, notExists } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { Array as Arr, Context, Effect, Layer, Option, Record as Rec, pipe } from "effect";
import { FetchHttpClient, HttpClient, HttpClientResponse } from "effect/http";

import { query } from "#/shared/api/index.server.ts";
import { ToolError } from "#/shared/api/index.ts";
import type { CatalogDb, CatalogRelations } from "#/shared/db/index.server.ts";
import { part, video } from "#/shared/db/index.ts";

import { resolveSongs } from "./resolve-songs.server.ts";
import { readSheet, songKey } from "./song-sheet.ts";
import type { Sheet, SheetWork } from "./song-sheet.ts";

export type SheetTexts = Readonly<{ works: string; songs: string }>;

export class SongSheetSource extends Context.Service<
  SongSheetSource,
  Readonly<{ read: Effect.Effect<SheetTexts, ToolError> }>
>()("med-db/features/edit-catalog/api/import-sheet.server/SongSheetSource") {}

const SHEET_URL =
  "https://docs.google.com/spreadsheets/d/1cdIz9drmolM-LfNZHMV1Du_kDlH9E0G51hMnL71rK0w/export?format=csv";
const WORKS_GID = 682_477_564;
const SONGS_GID = 0;
const BOTH_AT_ONCE = 2;

const failed = (cause: Readonly<{ message: string }>): ToolError =>
  ToolError.make({ message: `the song list spreadsheet could not be read: ${cause.message}` });

const csvOf = (client: HttpClient.HttpClient, gid: number): Effect.Effect<string, ToolError> =>
  client.get(`${SHEET_URL}&gid=${gid.toString()}`).pipe(
    Effect.flatMap(HttpClientResponse.filterStatusOk),
    Effect.flatMap((response) => response.text),
    Effect.mapError(failed),
  );

export const liveSongSheet: Layer.Layer<SongSheetSource> = Layer.effect(
  SongSheetSource,
  Effect.gen(function* live() {
    const client = yield* HttpClient.HttpClient;
    return SongSheetSource.of({
      read: Effect.all(
        { works: csvOf(client, WORKS_GID), songs: csvOf(client, SONGS_GID) },
        { concurrency: BOTH_AT_ONCE },
      ),
    });
  }),
).pipe(Layer.provide(FetchHttpClient.layer));

const PARTS_PER_INSERT = 30;
const FIRST_POSITION = 1;
const ONE_QUERY_AT_A_TIME = 1;

type Step<Value> = Effect.Effect<Value, ToolError, CatalogDb | SongSheetSource>;

export type ImportedVideo = Readonly<{
  videoId: string;
  id: number;
  parts: number;
  createdSongs: number;
  declaredCount?: number;
}>;

type PartRow = Readonly<{ videoId: number; position: number; songId: number }>;

type Waiting = Readonly<{ work: SheetWork; id: number }>;

const positioned = (waiting: Waiting, songIds: readonly number[]): readonly PartRow[] =>
  pipe(
    songIds,
    Arr.map((songId, index) => ({
      videoId: waiting.id,
      position: index + FIRST_POSITION,
      songId,
    })),
  );

const writeParts = (
  waiting: Waiting,
  songIds: readonly number[],
): Effect.Effect<void, ToolError, CatalogDb> =>
  query((db) =>
    pipe(
      positioned(waiting, songIds),
      Arr.chunksOf(PARTS_PER_INSERT),
      Arr.map((chunk) => db.insert(part).values([...chunk])),
      Arr.match({
        onEmpty: (): Promise<readonly unknown[]> => Promise.resolve([]),
        onNonEmpty: ([first, ...rest]) => db.batch([first, ...rest]),
      }),
    ),
  ).pipe(Effect.asVoid);

const idsOf = (work: SheetWork, ids: Readonly<Record<string, number>>): readonly number[] =>
  pipe(
    work.songs,
    Arr.flatMap((sheetSong) => Option.toArray(Rec.get(ids, songKey(sheetSong)))),
  );

const importWork = (sheet: Sheet, waiting: Waiting): Step<ImportedVideo> =>
  Effect.gen(function* importOne() {
    const { work, id } = waiting;
    const { ids, created } = yield* resolveSongs(sheet, work.songs);
    const songIds = idsOf(work, ids);
    yield* writeParts(waiting, songIds);
    return {
      videoId: work.videoKey,
      id,
      parts: songIds.length,
      createdSongs: created,
      ...Option.match(work.declaredCount, {
        onNone: () => ({}),
        onSome: (declaredCount) => ({ declaredCount }),
      }),
    };
  });

const hasNoParts = (db: DrizzleD1Database<CatalogRelations>): SQL =>
  notExists(db.select({ id: part.id }).from(part).where(eq(part.videoId, video.id)));

const videosWithoutParts = query((db) =>
  db
    .select({ id: video.id, videoId: video.videoId })
    .from(video)
    .where(and(isNotNull(video.videoId), hasNoParts(db)))
    .all(),
);

type Empty = Readonly<{ id: number; videoId: string | null }>;

const waitingWorks = (sheet: Sheet, empty: readonly Empty[]): readonly Waiting[] => {
  const byKey = Arr.groupBy(empty, ({ videoId }) => videoId ?? "");
  return pipe(
    sheet.works,
    Arr.flatMap((work) =>
      pipe(
        Rec.get(byKey, work.videoKey),
        Option.flatMap(Arr.head),
        Option.map(({ id }) => ({ work, id })),
        Option.toArray,
      ),
    ),
  );
};

export const importSheetParts = Effect.fn("mcp.sheet.import")(function* importSheetParts(
  limit: number,
) {
  const source = yield* SongSheetSource;
  const texts = yield* source.read;
  const sheet = yield* readSheet(texts.works, texts.songs);
  const empty = yield* videosWithoutParts;
  const waiting = waitingWorks(sheet, empty);
  const taken = Arr.take(waiting, limit);
  const imported = yield* Effect.forEach(taken, (entry) => importWork(sheet, entry), {
    concurrency: ONE_QUERY_AT_A_TIME,
  });
  return { imported, remaining: waiting.length - imported.length };
});
