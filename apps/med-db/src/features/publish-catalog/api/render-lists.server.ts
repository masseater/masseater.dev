import { Array as Arr, Effect, Option, pipe } from "effect";

import { getLastIds, getStats, rankSongs, rankVideos } from "#/entities/catalog/index.server.ts";
import {
  HOME_LIMITS,
  HomeDataJson,
  PersonSummariesJson,
  SongSummariesJson,
  VideoSummariesJson,
  publishedData,
} from "#/entities/catalog/index.ts";
import { listPeople } from "#/entities/person/index.server.ts";
import { listSongs } from "#/entities/song/index.server.ts";
import { listVideos } from "#/entities/video/index.server.ts";
import { fromCatalog } from "#/shared/db/index.server.ts";
import { personAlias, songAlias } from "#/shared/db/index.ts";

import { jsonObject } from "./published-object.server.ts";

type AliasRow = Readonly<{ owner: number; alias: string }>;

const aliasesBy = (rows: readonly AliasRow[]): ((id: number) => readonly string[]) => {
  const grouped = Arr.groupBy(rows, (row) => row.owner.toString());
  return (id) =>
    pipe(
      Option.fromUndefinedOr(grouped[id.toString()]),
      Option.match({
        onNone: () => [],
        onSome: (found) =>
          pipe(
            found,
            Arr.map((row) => row.alias),
          ),
      }),
    );
};

const homeData = Effect.all(
  {
    stats: Effect.all([getStats, getLastIds], { concurrency: "unbounded" }).pipe(
      Effect.map(([counts, last]) => ({ ...counts, ...last })),
    ),
    videos: rankVideos(HOME_LIMITS.videos),
    songs: rankSongs(HOME_LIMITS.songs),
  },
  { concurrency: "unbounded" },
);

const songsWithAliases = Effect.all(
  [
    listSongs(Option.none()),
    fromCatalog((db) =>
      db.select({ owner: songAlias.songId, alias: songAlias.alias }).from(songAlias),
    ),
  ],
  { concurrency: "unbounded" },
).pipe(
  Effect.map(([songs, aliases]) => {
    const aliasesOf = aliasesBy(aliases);
    return pipe(
      songs,
      Arr.map((song) => Object.assign(song, { aliases: aliasesOf(song.id) })),
    );
  }),
);

const peopleWithAliases = Effect.all(
  [
    listPeople(Option.none()),
    fromCatalog((db) =>
      db.select({ owner: personAlias.personId, alias: personAlias.alias }).from(personAlias),
    ),
  ],
  { concurrency: "unbounded" },
).pipe(
  Effect.map(([people, aliases]) => {
    const aliasesOf = aliasesBy(aliases);
    return pipe(
      people,
      Arr.map((found) => Object.assign(found, { aliases: aliasesOf(found.id) })),
    );
  }),
);

const homeObject = jsonObject({ schema: HomeDataJson, url: publishedData.home });

const videosObject = jsonObject({ schema: VideoSummariesJson, url: publishedData.videos });

const songsObject = jsonObject({ schema: SongSummariesJson, url: publishedData.songs });

const peopleObject = jsonObject({ schema: PersonSummariesJson, url: publishedData.people });

export const renderLists = Effect.all(
  [
    homeData.pipe(Effect.flatMap(homeObject)),
    listVideos({}).pipe(Effect.flatMap(videosObject)),
    songsWithAliases.pipe(Effect.flatMap(songsObject)),
    peopleWithAliases.pipe(Effect.flatMap(peopleObject)),
  ],
  { concurrency: "unbounded" },
).pipe(Effect.withSpan("publish.render.lists"));
