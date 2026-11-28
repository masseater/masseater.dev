import { Array as Arr, Boolean as Bool, Effect, Option, pipe } from "effect";

import { getStats } from "#/entities/catalog/index.server.ts";
import { ENTRY, ENTRY_KINDS } from "#/entities/catalog/index.ts";
import type { EntryKind, FindInput } from "#/entities/catalog/index.ts";
import { listPeople } from "#/entities/person/index.server.ts";
import { listSongs } from "#/entities/song/index.server.ts";
import { listVideos } from "#/entities/video/index.server.ts";
import { keywordOf } from "#/shared/db/index.server.ts";

const LIMIT = 30;

const listed = <Row extends object>(
  entry: EntryKind,
  rows: readonly Row[],
): readonly (Row & Readonly<{ entry: EntryKind }>)[] =>
  pipe(
    rows,
    Arr.take(LIMIT),
    Arr.map((row) => ({ entry, ...row })),
  );

const kindsOf = (kind: Option.Option<EntryKind>): readonly EntryKind[] =>
  Option.match(kind, { onNone: () => ENTRY_KINDS, onSome: Arr.of });

const section = <Row, Failure, Services>(
  enabled: boolean,
  effect: Effect.Effect<readonly Row[], Failure, Services>,
): Effect.Effect<readonly Row[], Failure, Services> =>
  Bool.match(enabled, {
    onFalse: () => Effect.succeed<readonly Row[]>([]),
    onTrue: () => effect,
  });

export const findCatalog = Effect.fn("mcp.catalog.find")(function* findCatalog(
  input: typeof FindInput.Type,
) {
  const keyword = keywordOf(input.query);
  const kind = Option.fromUndefinedOr(input.kind);
  if (Option.isNone(keyword) && Option.isNone(kind)) {
    return { counts: yield* getStats };
  }
  const kinds = kindsOf(kind);
  const songs = yield* section(Arr.contains(kinds, ENTRY.song), listSongs(keyword));
  const videos = yield* section(
    Arr.contains(kinds, ENTRY.video),
    listVideos({ keyword: input.query }),
  );
  const people = yield* section(Arr.contains(kinds, ENTRY.person), listPeople(keyword));
  return {
    songs: listed(ENTRY.song, songs),
    videos: listed(ENTRY.video, videos),
    people: listed(ENTRY.person, people),
    truncated: Arr.some([songs, videos, people], (rows) => rows.length > LIMIT),
  };
});
