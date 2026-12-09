import { Array as Arr, Effect, Number, Option, Order, pipe, Record, String as Str } from "effect";

import { fromCatalog } from "#/catalog/index.server.ts";
import { listedIn, lookup, pageTitleOf } from "#/catalog/index.ts";
import type { Catalog, PartRow, SongRow } from "#/catalog/index.ts";
import { songFacts } from "#/song/song-facts.ts";

import { songNeighbors } from "./neighbors.server.ts";
import { quoteReach, sourcesByVideo, videoSummaries } from "./quote-reach.server.ts";
import type { QuotePair, VideoSummary } from "./quote-reach.server.ts";

const byPosition = Order.mapInput(Order.Number, ({ position }: PartRow) => position);

/** @hime5 med-db.song.server.used-part */
type UsedPart = Readonly<{
  id: number;
  position: number;
  startSec: number | null;
  video: VideoSummary;
}>;

/** @hime5 med-db.song.server.found-song */
type FoundSong = SongRow & Readonly<{ pageTitle: string; parts: readonly UsedPart[] }>;

const usedPart =
  (catalog: Catalog) =>
  (part: PartRow): readonly UsedPart[] =>
    pipe(
      lookup(catalog.video)(part.videoId),
      Option.map(({ id, title, kind, thumbnailUrl }) => ({
        id: part.id,
        position: part.position,
        startSec: part.startSec,
        video: { id, title, kind, thumbnailUrl },
      })),
      Option.toArray,
    );

const partsOfSong = (catalog: Catalog, id: number): readonly UsedPart[] =>
  pipe(Arr.sort(listedIn(catalog.partsOfSong)(id), byPosition), Arr.flatMap(usedPart(catalog)));

const findSong = (catalog: Catalog, id: number): Option.Option<FoundSong> =>
  pipe(
    lookup(catalog.song)(id),
    Option.map((song) => ({
      id: song.id,
      title: song.title,
      artist: song.artist,
      url: song.url,
      genre: song.genre,
      note: song.note,
      aliases: song.aliases,
      facts: song.facts,
      pageTitle: pageTitleOf(catalog.pageTitle.song, song.id, song.title),
      parts: partsOfSong(catalog, id),
    })),
  );

/** @hime5 med-db.song.server.direct-use */
type DirectUse = VideoSummary & Readonly<{ parts: readonly UsedPart[] }>;

/** @hime5 med-db.song.server.indirect-use */
type IndirectUse = VideoSummary & Readonly<{ via: readonly VideoSummary[] }>;

const byTitle = Order.make<VideoSummary>((left, right) =>
  Number.sign(pipe(left.title, Str.localeCompare(right.title))),
);

const byVideo = (parts: readonly UsedPart[]): readonly DirectUse[] =>
  pipe(
    Record.values(Arr.groupBy(parts, (used) => used.video.id.toString())),
    Arr.map((uses): DirectUse => {
      const { video } = Arr.headNonEmpty(uses);
      return {
        id: video.id,
        title: video.title,
        kind: video.kind,
        thumbnailUrl: video.thumbnailUrl,
        parts: uses,
      };
    }),
    (uses) => Arr.sort(uses, byTitle),
  );

const indirectUsage = (catalog: Catalog, reach: readonly QuotePair[]): readonly IndirectUse[] => {
  const summaries = videoSummaries(catalog, reach.flat());
  const summaryOf = (videoId: number): readonly VideoSummary[] =>
    Option.toArray(Option.fromUndefinedOr(summaries.get(videoId)));
  return pipe(
    [...sourcesByVideo(reach)],
    Arr.flatMap(([videoId, sources]) =>
      pipe(
        summaryOf(videoId),
        Arr.map((quoting): IndirectUse => ({
          id: quoting.id,
          title: quoting.title,
          kind: quoting.kind,
          thumbnailUrl: quoting.thumbnailUrl,
          via: pipe(sources, Arr.flatMap(summaryOf)),
        })),
      ),
    ),
    (uses) => Arr.sort(uses, byTitle),
  );
};

/** @hime5 med-db.song.server.song-uses */
type SongUses = Readonly<{
  song: FoundSong;
  direct: readonly DirectUse[];
  indirect: readonly IndirectUse[];
}>;

const usesOf =
  (catalog: Catalog) =>
  (song: FoundSong): SongUses => {
    const direct = byVideo(song.parts);
    const sources = pipe(
      direct,
      Arr.map((use) => use.id),
    );
    return { song, direct, indirect: indirectUsage(catalog, quoteReach(catalog, sources)) };
  };

const songIn =
  (id: number) =>
  (catalog: Catalog): Option.Option<SongUses> =>
    pipe(findSong(catalog, id), Option.map(usesOf(catalog)));

export const getSong = Effect.fn("catalog.song")(function* getSong(id: number) {
  const found = yield* fromCatalog(songIn(id));
  if (Option.isNone(found)) {
    return Option.none();
  }
  const { song, direct, indirect } = found.value;
  const around = yield* songNeighbors(id);
  return Option.some({
    id: song.id,
    title: song.title,
    pageTitle: song.pageTitle,
    artist: song.artist,
    url: song.url,
    genre: song.genre,
    note: song.note,
    facts: songFacts({
      note: Option.fromNullOr(song.note),
      artist: Option.fromNullOr(song.artist),
      genre: Option.fromNullOr(song.genre),
      facts: song.facts,
    }),
    neighbors: around,
    aliases: song.aliases,
    direct,
    indirect,
  });
});
