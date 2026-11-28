import { Array as Arr, Boolean as Bool, Effect, Option, pipe } from "effect";

import { getStats } from "#/entities/catalog/index.server.ts";
import type { FindInput } from "#/entities/catalog/index.ts";
import { listPeople } from "#/entities/person/index.server.ts";
import { listSongs } from "#/entities/song/index.server.ts";
import { listVideos } from "#/entities/video/index.server.ts";
import { keywordOf } from "#/shared/db/index.server.ts";

type Kind = "song" | "video" | "person";

const LIMIT = 30;

const KINDS: readonly Kind[] = ["song", "video", "person"];

const listed = <Row extends object>(
  entry: Kind,
  rows: readonly Row[],
): readonly (Row & Readonly<{ entry: Kind }>)[] =>
  pipe(
    rows,
    Arr.take(LIMIT),
    Arr.map((row) => ({ entry, ...row })),
  );

const kindsOf = (kind: Option.Option<Kind>): readonly Kind[] =>
  Option.match(kind, { onNone: () => KINDS, onSome: Arr.of });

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
  const songs = yield* section(Arr.contains(kinds, "song"), listSongs(keyword));
  const videos = yield* section(Arr.contains(kinds, "video"), listVideos({ keyword: input.query }));
  const people = yield* section(Arr.contains(kinds, "person"), listPeople(keyword));
  return {
    songs: listed("song", songs),
    videos: listed("video", videos),
    people: listed("person", people),
    truncated: Arr.some([songs, videos, people], (rows) => rows.length > LIMIT),
  };
});
