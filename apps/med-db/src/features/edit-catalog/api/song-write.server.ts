import { and, eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { Array as Arr, Effect, Option, Record as Rec, pipe, Struct } from "effect";

import type { SongChangesInput, SongDetail, SongMergeInput } from "#/entities/catalog/index.ts";
import { getSong } from "#/entities/song/index.server.ts";
import { orMissing, query } from "#/shared/api/index.server.ts";
import { ToolError } from "#/shared/api/index.ts";
import type { CatalogRelations, CatalogDb } from "#/shared/db/index.server.ts";
import { part, song, songAlias, songFact } from "#/shared/db/index.ts";

type Statement = BatchItem<"sqlite">;

const SONG_MISSING = "song not found";
const SAME_SONG = "keep and remove must differ";

const songDetail = (id: number): Effect.Effect<SongDetail, ToolError, CatalogDb> =>
  getSong(id).pipe(orMissing(SONG_MISSING));

const aliasInserts =
  (db: DrizzleD1Database<CatalogRelations>) =>
  (songId: number, aliases: readonly string[]): readonly Statement[] =>
    pipe(
      aliases,
      Arr.map((alias) => db.insert(songAlias).values({ songId, alias }).onConflictDoNothing()),
    );

const addAliases = (
  songId: number,
  aliases: readonly string[],
): Effect.Effect<unknown, ToolError, CatalogDb> =>
  Effect.forEach(
    aliases,
    (alias) => query((db) => db.insert(songAlias).values({ songId, alias }).onConflictDoNothing()),
    { concurrency: 1 },
  );

const writeFact = (
  songId: number,
  name: string,
  value: string | null,
): Effect.Effect<unknown, ToolError, CatalogDb> =>
  Option.match(Option.fromNullOr(value), {
    onNone: () =>
      query((db) =>
        db.delete(songFact).where(and(eq(songFact.songId, songId), eq(songFact.name, name))),
      ),
    onSome: (text) =>
      query((db) =>
        db
          .insert(songFact)
          .values({ songId, name, value: text })
          .onConflictDoUpdate({ target: [songFact.songId, songFact.name], set: { value: text } }),
      ),
  });

export const updateSong = Effect.fn("mcp.song.update")(function* updateSong(
  input: SongChangesInput,
) {
  const { id } = input;
  const patch = Struct.omit(input, ["entry", "id", "facts", "addAliases", "removeAliases"]);
  if (Arr.isReadonlyArrayNonEmpty(Struct.keys(patch))) {
    yield* query((db) => db.update(song).set(patch).where(eq(song.id, id)));
  }
  yield* Effect.forEach(
    Rec.toEntries(input.facts ?? {}),
    ([name, value]) => writeFact(id, name, value),
    {
      concurrency: 1,
    },
  );
  yield* addAliases(id, input.addAliases ?? []);
  yield* Effect.forEach(
    input.removeAliases ?? [],
    (alias) =>
      query((db) =>
        db.delete(songAlias).where(and(eq(songAlias.songId, id), eq(songAlias.alias, alias))),
      ),
    { concurrency: 1 },
  );
  return yield* songDetail(id);
});

export const deleteSong = Effect.fn("mcp.song.delete")(function* deleteSong(id: number) {
  const deleted = yield* query((db) =>
    db.delete(song).where(eq(song.id, id)).returning({ id: song.id }).get(),
  );
  return yield* Effect.succeed(Option.fromUndefinedOr(deleted)).pipe(orMissing(SONG_MISSING));
});

export const mergeSongs = Effect.fn("mcp.song.merge")(function* mergeSongs(input: SongMergeInput) {
  if (input.remove === input.keep) {
    return yield* ToolError.make({ message: SAME_SONG });
  }
  const source = yield* songDetail(input.remove);
  yield* songDetail(input.keep);
  yield* query((db) =>
    db.batch([
      db.update(part).set({ songId: input.keep }).where(eq(part.songId, input.remove)),
      ...aliasInserts(db)(input.keep, [source.title, ...source.aliases]),
      db.delete(song).where(eq(song.id, input.remove)),
    ]),
  );
  return yield* songDetail(input.keep);
});
