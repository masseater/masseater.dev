import { Array as Arr, HashSet, Option, Order, pipe, String as Str } from "effect";

import type { PersonSummary, SongSummary, VideoSummary } from "#/catalog-views/published.ts";
import { listedIn } from "#/catalog/index.ts";
import type { Catalog, PartRow, PersonRow, SongRow, VideoRow } from "#/catalog/index.ts";

/** @hime5 med-db.summaries.none */
const NONE = 0;

const countOf = <Row>(rows: ReadonlyMap<number, readonly Row[]>, id: number): number =>
  pipe(
    Option.fromUndefinedOr(rows.get(id)),
    Option.match({ onNone: () => NONE, onSome: (found) => found.length }),
  );

const distinctVideos = (parts: readonly PartRow[]): number =>
  pipe(
    parts,
    Arr.map(({ videoId }) => videoId),
    HashSet.fromIterable,
    HashSet.size,
  );

const usesOf = (catalog: Catalog, id: number): number =>
  distinctVideos(listedIn(catalog.partsOfSong)(id));

const byTitle = Order.mapInput(Str.Order, ({ title }: Readonly<{ title: string }>) => title);

const byName = Order.mapInput(Str.Order, ({ name }: Readonly<{ name: string }>) => name);

const byId = Order.mapInput(Order.Number, ({ id }: Readonly<{ id: number }>) => id);

const descending = <Row>(count: (row: Row) => number): Order.Order<Row> =>
  Order.flip(Order.mapInput(Order.Number, count));

const videoOrder = Order.combine<VideoSummary>(byTitle, byId);

const songOrder = Order.combine<SongSummary>(
  descending(({ useCount }: SongSummary) => useCount),
  Order.combine<SongSummary>(byTitle, byId),
);

const personOrder = Order.combine<PersonSummary>(
  descending(({ creditCount }: PersonSummary) => creditCount),
  Order.combine<PersonSummary>(byName, byId),
);

const videoSummary =
  (catalog: Catalog) =>
  (video: VideoRow): VideoSummary => ({
    id: video.id,
    title: video.title,
    kind: video.kind,
    videoId: video.videoId,
    uploader: video.uploader,
    publishedAt: video.publishedAt,
    thumbnailUrl: video.thumbnailUrl,
    partCount: countOf(catalog.partsOfVideo, video.id),
  });

const songSummary =
  (catalog: Catalog) =>
  (song: SongRow): SongSummary => ({
    id: song.id,
    title: song.title,
    artist: song.artist,
    useCount: usesOf(catalog, song.id),
    aliases: song.aliases,
  });

const personSummary =
  (catalog: Catalog) =>
  (person: PersonRow): PersonSummary => ({
    id: person.id,
    name: person.name,
    creditCount: countOf(catalog.creditsOf, person.id),
    aliases: person.aliases,
  });

export const videoSummaries = (catalog: Catalog): readonly VideoSummary[] => {
  const rows = pipe(catalog.videos, Arr.map(videoSummary(catalog)));
  return Arr.sort(rows, videoOrder);
};

export const songSummaries = (catalog: Catalog): readonly SongSummary[] => {
  const rows = pipe(catalog.songs, Arr.map(songSummary(catalog)));
  return Arr.sort(rows, songOrder);
};

export const personSummaries = (catalog: Catalog): readonly PersonSummary[] => {
  const rows = pipe(catalog.people, Arr.map(personSummary(catalog)));
  return Arr.sort(rows, personOrder);
};

/** @hime5 med-db.summaries.summaries */
export interface Summaries {
  readonly videos: readonly VideoSummary[];
  readonly songs: readonly SongSummary[];
  readonly people: readonly PersonSummary[];
}

export const summariesOf = (catalog: Catalog): Summaries => ({
  videos: videoSummaries(catalog),
  songs: songSummaries(catalog),
  people: personSummaries(catalog),
});
