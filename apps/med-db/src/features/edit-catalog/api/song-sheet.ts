import { Array as Arr, Effect, Option, Record as Rec, Stream, String as Str, pipe } from "effect";
import { Csv } from "effect/encoding";

import { ToolError } from "#/shared/api/index.ts";

// One song as the community song list gives it: the title and where it comes from.
export type SheetSong = Readonly<{ title: string; origin: string }>;

// One medley or collab of the abbreviation table with the songs the list credits to it.
export type SheetWork = Readonly<{
  abbreviation: string;
  videoKey: string;
  declaredCount: Option.Option<number>;
  songs: readonly SheetSong[];
}>;

export type Sheet = Readonly<{
  works: readonly SheetWork[];
  // How many different songs of the whole list share each title.
  titleCounts: Readonly<Record<string, number>>;
}>;

type Cells = readonly string[];

type Columns = Readonly<{ abbreviation: number; video: number; count: number }>;

type Listed = Readonly<{ song: SheetSong; works: readonly string[] }>;

type Entry = Readonly<{
  abbreviation: string;
  videoKey: string;
  declaredCount: Option.Option<number>;
}>;

const NOT_FOUND = -1;
const ONE = 1;
const NONE = 0;
const SONG_TITLE = 0;
const SONG_ORIGIN = 1;
const SONG_WORKS = 2;
const SONG_HEADER_ROWS = 2;
const WORK_SEPARATOR = "、";
const NICONICO_ID = /\b(?:sm|nm|so)\d+\b/gu;
const YOUTUBE_ID = /(?:v=|youtu\.be\/)(?<id>[\w-]{11})/u;
const PARENTHESIS = /[(（]/u;
const FIRST_CAPTURE = 1;
const BOTH_AT_ONCE = 2;

export const songKey = ({ title, origin }: SheetSong): string => `${title}\n${origin}`;

const cellOf = (row: Cells, index: number): string =>
  pipe(
    Arr.get(row, index),
    Option.getOrElse(() => ""),
    Str.trim,
  );

const csvRows = (text: string): Effect.Effect<readonly Cells[], ToolError> =>
  Stream.make(text).pipe(
    Stream.pipeThroughChannel(Csv.decodeString()),
    Stream.runCollect,
    Effect.mapError(({ message }) =>
      ToolError.make({ message: `the song list is not CSV: ${message}` }),
    ),
  );

const columnOf = (header: Cells, name: string): number =>
  pipe(
    header,
    Arr.findFirstIndex((cell) => Str.trim(cell) === name),
    Option.getOrElse(() => NOT_FOUND),
  );

const youtubeKey = (cell: string): Option.Option<string> =>
  pipe(Str.match(YOUTUBE_ID)(cell), Option.flatMap(Arr.get(FIRST_CAPTURE)));

// Several ids without parentheses are the parts of one work posted as several videos.
const videoKeyOf = (cell: string): Option.Option<string> => {
  const ids = pipe(
    Arr.fromIterable(Str.matchAll(NICONICO_ID)(cell)),
    Arr.map(([id]) => id),
  );
  return Arr.match(ids, {
    onEmpty: () => youtubeKey(cell),
    onNonEmpty: ([first]) =>
      Option.liftPredicate(first, () => ids.length === ONE || PARENTHESIS.test(cell)),
  });
};

const countOf = (cell: string): Option.Option<number> =>
  pipe(
    Option.liftPredicate(cell, Str.isNonEmpty),
    Option.map(Number),
    Option.filter(Number.isInteger),
  );

const entryOf =
  (columns: Columns) =>
  (row: Cells): Option.Option<Entry> =>
    pipe(
      videoKeyOf(cellOf(row, columns.video)),
      Option.filter(() => Str.isNonEmpty(cellOf(row, columns.abbreviation))),
      Option.map((videoKey) => ({
        abbreviation: cellOf(row, columns.abbreviation),
        videoKey,
        declaredCount: countOf(cellOf(row, columns.count)),
      })),
    );

const columnsOf = (header: Cells): Columns => ({
  abbreviation: columnOf(header, "略称"),
  video: columnOf(header, "動画ID(元動画)"),
  count: columnOf(header, "曲数"),
});

const entriesFrom = (header: Cells, body: readonly Cells[]): readonly Entry[] => {
  const toEntry = entryOf(columnsOf(header));
  return pipe(body, Arr.map(toEntry), Arr.getSomes);
};

const entriesOf = (rows: readonly Cells[]): readonly Entry[] =>
  Arr.match(rows, {
    onEmpty: () => [],
    onNonEmpty: ([header, ...body]) => entriesFrom(header, body),
  });

const worksOf = (cell: string): readonly string[] =>
  pipe(cell, Str.split(WORK_SEPARATOR), Arr.map(Str.trim), Arr.filter(Str.isNonEmpty), Arr.dedupe);

// A row without works is a section heading such as "あ(802)".
const listedOf = (row: Cells): Option.Option<Listed> =>
  Option.liftPredicate(
    {
      song: { title: cellOf(row, SONG_TITLE), origin: cellOf(row, SONG_ORIGIN) },
      works: worksOf(cellOf(row, SONG_WORKS)),
    },
    ({ song, works }) => Str.isNonEmpty(song.title) && works.length > NONE,
  );

const sameSong = (left: SheetSong, right: SheetSong): boolean => songKey(left) === songKey(right);

const titleCountsOf = (listed: readonly Listed[]): Readonly<Record<string, number>> =>
  pipe(
    listed,
    Arr.map(({ song }) => song),
    Arr.dedupeWith(sameSong),
    Arr.groupBy(({ title }) => title),
    Rec.map((group) => group.length),
  );

const songsByWork = (listed: readonly Listed[]): Readonly<Record<string, readonly SheetSong[]>> =>
  pipe(
    listed,
    Arr.flatMap(({ song, works }) =>
      pipe(
        works,
        Arr.map((work): readonly [string, SheetSong] => [work, song]),
      ),
    ),
    Arr.groupBy(([work]) => work),
    Rec.map((pairs) =>
      pipe(
        pairs,
        Arr.map(([, song]) => song),
        Arr.dedupeWith(sameSong),
      ),
    ),
  );

const joined = (worksRows: readonly Cells[], songRows: readonly Cells[]): Sheet => {
  const listed = pipe(songRows, Arr.drop(SONG_HEADER_ROWS), Arr.map(listedOf), Arr.getSomes);
  const byWork = songsByWork(listed);
  return {
    titleCounts: titleCountsOf(listed),
    works: pipe(
      entriesOf(worksRows),
      Arr.map((entry) =>
        pipe(
          Rec.get(byWork, entry.abbreviation),
          Option.map((songs): SheetWork => ({
            abbreviation: entry.abbreviation,
            videoKey: entry.videoKey,
            declaredCount: entry.declaredCount,
            songs,
          })),
        ),
      ),
      Arr.getSomes,
    ),
  };
};

// Join the abbreviation table and the song list of the community spreadsheet.
export const readSheet = (worksCsv: string, songsCsv: string): Effect.Effect<Sheet, ToolError> =>
  Effect.all([csvRows(worksCsv), csvRows(songsCsv)], { concurrency: BOTH_AT_ONCE }).pipe(
    Effect.map(([worksRows, songRows]) => joined(worksRows, songRows)),
  );
