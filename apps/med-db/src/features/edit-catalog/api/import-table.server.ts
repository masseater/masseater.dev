import { eq } from "drizzle-orm";
import { Array as Arr, Context, Effect, Layer, Option, String as Str, pipe } from "effect";
import { FetchHttpClient, HttpClient, HttpClientResponse } from "effect/http";

import type { ImportSheetTableInput, PartInput } from "#/entities/catalog/index.ts";
import { orMissing, query } from "#/shared/api/index.server.ts";
import { ToolError } from "#/shared/api/index.ts";
import type { CatalogDb } from "#/shared/db/index.server.ts";
import { video } from "#/shared/db/index.ts";

import { registerVideo } from "./register-video.server.ts";
import { cellOf, csvRows } from "./song-sheet.ts";
import type { Cells } from "./song-sheet.ts";

export type TableRequest = typeof ImportSheetTableInput.Type;

type Part = typeof PartInput.Type;

export class SheetTableSource extends Context.Service<
  SheetTableSource,
  Readonly<{
    read: (sheetId: string, gid: number | undefined) => Effect.Effect<string, ToolError>;
  }>
>()("med-db/features/edit-catalog/api/import-table.server/SheetTableSource") {}

const SHEET_ORIGIN = "https://docs.google.com/spreadsheets/d/";
const DEFAULT_LIMIT = 100;
const NONE = 0;
const NAME_SEPARATOR = /[／|、]/u;
const SOURCE_LINE = "曲目・順序の出典";

const exportUrl = (sheetId: string, gid: number | undefined): string =>
  `${SHEET_ORIGIN}${encodeURIComponent(sheetId)}/export?format=csv${Option.match(
    Option.fromUndefinedOr(gid),
    { onNone: () => "", onSome: (found) => `&gid=${found.toString()}` },
  )}`;

export const liveSheetTable: Layer.Layer<SheetTableSource> = Layer.effect(
  SheetTableSource,
  Effect.gen(function* live() {
    const client = yield* HttpClient.HttpClient;
    return SheetTableSource.of({
      read: (sheetId, gid) =>
        client.get(exportUrl(sheetId, gid)).pipe(
          Effect.flatMap(HttpClientResponse.filterStatusOk),
          Effect.flatMap((response) => response.text),
          Effect.mapError(({ message }) =>
            ToolError.make({ message: `the spreadsheet could not be read: ${message}` }),
          ),
        ),
    });
  }),
).pipe(Layer.provide(FetchHttpClient.layer));

const namesOf = (cell: string): readonly string[] =>
  pipe(Str.split(cell, NAME_SEPARATOR), Arr.map(Str.trim), Arr.filter(Str.isNonEmpty));

const optionalCell = (row: Cells, column: number | undefined): Option.Option<string> =>
  pipe(
    Option.fromUndefinedOr(column),
    Option.map((index) => cellOf(row, index)),
    Option.filter(Str.isNonEmpty),
  );

const optionalNames = (row: Cells, column: number | undefined): Readonly<{ names?: string[] }> =>
  pipe(
    optionalCell(row, column),
    Option.map(namesOf),
    Option.filter(Arr.isReadonlyArrayNonEmpty),
    Option.match({ onNone: () => ({}), onSome: (names) => ({ names: [...names] }) }),
  );

const partOf =
  (request: TableRequest) =>
  (row: Cells): Part => ({
    songTitle: cellOf(row, request.titleColumn),
    ...Option.match(optionalCell(row, request.bpmColumn), {
      onNone: () => ({}),
      onSome: (bpm) => ({ bpm }),
    }),
    ...Option.match(optionalCell(row, request.labelColumn), {
      onNone: () => ({}),
      onSome: (label) => ({ label }),
    }),
    ...Option.match(Option.fromUndefinedOr(optionalNames(row, request.staffColumn).names), {
      onNone: () => ({}),
      onSome: (staff) => ({ staff }),
    }),
    ...Option.match(Option.fromUndefinedOr(optionalNames(row, request.audioStaffColumn).names), {
      onNone: () => ({}),
      onSome: (audioStaff) => ({ audioStaff }),
    }),
    ...Option.match(Option.fromUndefinedOr(optionalNames(row, request.videoStaffColumn).names), {
      onNone: () => ({}),
      onSome: (videoStaff) => ({ videoStaff }),
    }),
  });

const matches =
  (request: TableRequest) =>
  (row: Cells): boolean =>
    Option.match(Option.fromUndefinedOr(request.matchColumn), {
      onNone: () => true,
      onSome: (column) => cellOf(row, column) === (request.matchValue ?? ""),
    });

const rowsOf = (request: TableRequest, text: string): Effect.Effect<readonly Cells[], ToolError> =>
  csvRows(text).pipe(
    Effect.map((rows) =>
      pipe(
        rows,
        Arr.drop(request.skipRows),
        Arr.filter(matches(request)),
        Arr.filter((row) => Str.isNonEmpty(cellOf(row, request.titleColumn))),
      ),
    ),
  );

type Target = Readonly<{ url: string; title: string; note: string | null }>;

const targetOf = (videoId: string): Effect.Effect<Target, ToolError, CatalogDb> =>
  query((db) =>
    db
      .select({ url: video.url, title: video.title, note: video.note })
      .from(video)
      .where(eq(video.videoId, videoId))
      .get(),
  ).pipe(Effect.map(Option.fromUndefinedOr), orMissing("the video is not registered"));

const noteWith = (current: string | null, request: TableRequest): Option.Option<string> =>
  pipe(
    Option.fromUndefinedOr(request.sourceNote),
    Option.map((source) =>
      pipe(
        Str.split(current ?? "", "\n"),
        Arr.filter((line) => Str.isNonEmpty(line) && !Str.startsWith(SOURCE_LINE)(line)),
        Arr.append(`${SOURCE_LINE}: ${source}`),
        Arr.join("\n"),
      ),
    ),
  );

const NO_FIELDS = {};

const noteField = (note: Option.Option<string>): Readonly<{ note?: string }> =>
  Option.match(note, { onNone: () => NO_FIELDS, onSome: (text) => ({ note: text }) });

const nextField = (written: number, total: number): Readonly<{ next?: number }> =>
  Option.match(
    Option.liftPredicate(written, (count) => count < total),
    {
      onNone: () => NO_FIELDS,
      onSome: (next) => ({ next }),
    },
  );

const firstNote = (target: Target, request: TableRequest, from: number): Option.Option<string> =>
  Option.flatMap(
    Option.liftPredicate(from, (start) => start === NONE),
    () => noteWith(target.note, request),
  );

export const importSheetTable = Effect.fn("mcp.sheet.table")(function* importSheetTable(
  request: TableRequest,
) {
  const source = yield* SheetTableSource;
  const text = yield* source.read(request.sheetId, request.gid);
  const rows = yield* rowsOf(request, text);
  const target = yield* targetOf(request.videoId);
  const from = request.from ?? NONE;
  const window = pipe(rows, Arr.drop(from), Arr.take(request.limit ?? DEFAULT_LIMIT));
  const parts = pipe(window, Arr.map(partOf(request)));
  yield* registerVideo({
    url: target.url,
    title: target.title,
    parts,
    append: from > NONE,
    ...noteField(firstNote(target, request, from)),
  });
  return {
    videoId: request.videoId,
    total: rows.length,
    written: window.length,
    ...nextField(from + window.length, rows.length),
  };
});
