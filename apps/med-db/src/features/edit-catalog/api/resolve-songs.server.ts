import { inArray } from "drizzle-orm";
import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";

import { query } from "#/shared/api/index.server.ts";
import type { ToolError } from "#/shared/api/index.ts";
import type { CatalogDb } from "#/shared/db/index.server.ts";
import { song } from "#/shared/db/index.ts";

import { songKey } from "./song-sheet.ts";
import type { Sheet, SheetSong } from "./song-sheet.ts";

const TITLES_PER_QUERY = 90;
const SONGS_PER_INSERT = 45;
const ONE = 1;
const ONE_QUERY_AT_A_TIME = 1;

type Known = Readonly<{ id: number; title: string; note: string | null }>;

const originNote = ({ origin }: SheetSong): Option.Option<string> =>
  pipe(
    Option.liftPredicate(origin, (text) => text !== ""),
    Option.map((text) => `出典: ${text}`),
  );

const noteText = (note: Option.Option<string>): string => Option.getOrElse(note, () => "");

const knownSongs = (
  titles: readonly string[],
): Effect.Effect<readonly Known[], ToolError, CatalogDb> =>
  Effect.forEach(
    Arr.chunksOf(titles, TITLES_PER_QUERY),
    (chunk) =>
      query((db) =>
        db
          .select({ id: song.id, title: song.title, note: song.note })
          .from(song)
          .where(inArray(song.title, [...chunk]))
          .all(),
      ),
    { concurrency: ONE_QUERY_AT_A_TIME },
  ).pipe(Effect.map(Arr.flatten));

// A song of the list is the existing song with the same title and source. A title that both the
// list and the catalog hold once is the same song even when its source was written differently.
const matchedSong = (
  sheet: Sheet,
  known: Readonly<Record<string, readonly Known[]>>,
  sheetSong: SheetSong,
): Option.Option<Known> => {
  const candidates = Rec.get(known, sheetSong.title).pipe(
    Option.getOrElse((): readonly Known[] => []),
  );
  const exact = Arr.findFirst(
    candidates,
    ({ note }) => noteText(Option.fromNullOr(note)) === noteText(originNote(sheetSong)),
  );
  const sole = pipe(
    Option.liftPredicate(candidates, (found) => found.length === ONE),
    Option.filter(() =>
      Option.exists(Rec.get(sheet.titleCounts, sheetSong.title), (count) => count === ONE),
    ),
    Option.flatMap(Arr.head),
  );
  return Option.orElse(exact, () => sole);
};

const insertedKey = (row: Readonly<{ title: string; note: string | null }>): string =>
  `${row.title}\n${noteText(Option.fromNullOr(row.note))}`;

const sheetSongKey = (sheetSong: SheetSong): string =>
  `${sheetSong.title}\n${noteText(originNote(sheetSong))}`;

const insertedPairs = (
  chunk: readonly SheetSong[],
  rows: readonly Known[],
): readonly (readonly [string, number])[] =>
  pipe(
    rows,
    Arr.flatMap((row) =>
      pipe(
        chunk,
        Arr.filter((sheetSong) => sheetSongKey(sheetSong) === insertedKey(row)),
        Arr.map((sheetSong): readonly [string, number] => [songKey(sheetSong), row.id]),
      ),
    ),
  );

const insertSongs = (
  chunk: readonly SheetSong[],
): Effect.Effect<readonly Known[], ToolError, CatalogDb> =>
  query((db) =>
    db
      .insert(song)
      .values(
        pipe(
          chunk,
          Arr.map((sheetSong) => ({
            title: sheetSong.title,
            note: Option.getOrNull(originNote(sheetSong)),
          })),
        ),
      )
      .returning({ id: song.id, title: song.title, note: song.note })
      .all(),
  );

const createdSongs = (
  missing: readonly SheetSong[],
): Effect.Effect<readonly (readonly [string, number])[], ToolError, CatalogDb> =>
  Effect.forEach(
    Arr.chunksOf(missing, SONGS_PER_INSERT),
    (chunk) => insertSongs(chunk).pipe(Effect.map((rows) => insertedPairs(chunk, rows))),
    { concurrency: ONE_QUERY_AT_A_TIME },
  ).pipe(Effect.map(Arr.flatten));

type Matched = Readonly<{ sheetSong: SheetSong; matched: Option.Option<Known> }>;

export type Resolution = Readonly<{ ids: Readonly<Record<string, number>>; created: number }>;

type Pair = readonly [string, number];

const titlesOf = (songs: readonly SheetSong[]): readonly string[] =>
  pipe(
    songs,
    Arr.map(({ title }) => title),
    Arr.dedupe,
  );

const missingOf = (matches: readonly Matched[]): readonly SheetSong[] =>
  pipe(
    matches,
    Arr.flatMap(({ sheetSong, matched }) =>
      Option.match(matched, { onNone: () => [sheetSong], onSome: () => [] }),
    ),
  );

const existingOf = (matches: readonly Matched[]): readonly Pair[] =>
  pipe(
    matches,
    Arr.flatMap(({ sheetSong, matched }) =>
      Option.match(matched, {
        onNone: (): readonly Pair[] => [],
        onSome: ({ id }): readonly Pair[] => [[songKey(sheetSong), id]],
      }),
    ),
  );

// Find or create the catalog song of each song of the list, by title and source.
export const resolveSongs = (
  sheet: Sheet,
  songs: readonly SheetSong[],
): Effect.Effect<Resolution, ToolError, CatalogDb> =>
  Effect.gen(function* resolve() {
    const found = yield* knownSongs(titlesOf(songs));
    const known = Arr.groupBy(found, ({ title }) => title);
    const matches = pipe(
      songs,
      Arr.map((sheetSong) => ({ sheetSong, matched: matchedSong(sheet, known, sheetSong) })),
    );
    const created = yield* createdSongs(missingOf(matches));
    return {
      ids: Rec.fromEntries([...existingOf(matches), ...created]),
      created: created.length,
    };
  });
