import { Array as Arr, Boolean as Bool, Option, pipe } from "effect";

import { VIDEO_KIND_LABEL } from "./files.ts";
import type { CatalogFiles, StaffRole, VideoKind } from "./files.ts";

type VideoInput = CatalogFiles["videos"][number];

type PartInput = NonNullable<VideoInput["parts"]>[number];

/** @hime5 med-db.catalog.video-row */
export type VideoRow = Readonly<{
  id: number;
  title: string;
  kind: VideoKind;
  videoId: string | null;
  url: string;
  uploader: string | null;
  publishedAt: string | null;
  thumbnailUrl: string | null;
  comment: string | null;
  partsOrdered: boolean;
}>;

/** @hime5 med-db.catalog.staff-row */
export type StaffRow = Readonly<{ personId: number; role: StaffRole }>;

/** @hime5 med-db.catalog.part-row */
export type PartRow = Readonly<{
  id: number;
  videoId: number;
  position: number;
  songId: number | null;
  refVideoId: number | null;
  label: string | null;
  bpm: string | null;
  bars: string | null;
  startSec: number | null;
  endSec: number | null;
  note: string | null;
  comment: string | null;
  staff: readonly StaffRow[];
}>;

/** @hime5 med-db.catalog.song-row */
export type SongRow = Readonly<{
  id: number;
  title: string;
  artist: string | null;
  url: string | null;
  genre: string | null;
  note: string | null;
  aliases: readonly string[];
  facts: readonly Readonly<{ name: string; value: string }>[];
}>;

/** @hime5 med-db.catalog.person-row */
export type PersonRow = Readonly<{ id: number; name: string; aliases: readonly string[] }>;

/** @hime5 med-db.catalog.credit-row */
export type CreditRow = Readonly<{ part: PartRow; role: StaffRole }>;

/** @hime5 med-db.catalog.catalog */
export interface Catalog {
  readonly videos: readonly VideoRow[];
  readonly songs: readonly SongRow[];
  readonly people: readonly PersonRow[];
  readonly parts: readonly PartRow[];
  readonly video: ReadonlyMap<number, VideoRow>;
  readonly song: ReadonlyMap<number, SongRow>;
  readonly person: ReadonlyMap<number, PersonRow>;
  readonly partsOfVideo: ReadonlyMap<number, readonly PartRow[]>;
  readonly partsOfSong: ReadonlyMap<number, readonly PartRow[]>;
  readonly partsQuoting: ReadonlyMap<number, readonly PartRow[]>;
  readonly creditsOf: ReadonlyMap<number, readonly CreditRow[]>;
  readonly pageTitle: PageTitles;
}

/** @hime5 med-db.catalog.page-titles */
export interface PageTitles {
  readonly video: ReadonlyMap<number, string>;
  readonly song: ReadonlyMap<number, string>;
  readonly person: ReadonlyMap<number, string>;
}

const orNull = <Value>(value: Value | undefined): Value | null =>
  Option.getOrNull(Option.fromUndefinedOr(value));

/** @hime5 med-db.catalog.none */
const NONE: readonly never[] = [];

const listOf = <Value>(value: readonly Value[] | undefined): readonly Value[] =>
  Option.getOrElse(Option.fromUndefinedOr(value), () => NONE);

const videoRow = ({ parts: _parts, ...video }: VideoInput): VideoRow => ({
  id: video.id,
  title: video.title,
  kind: video.kind,
  videoId: orNull(video.videoId),
  url: video.url,
  uploader: orNull(video.uploader),
  publishedAt: orNull(video.publishedAt),
  thumbnailUrl: orNull(video.thumbnailUrl),
  comment: orNull(video.comment),
  partsOrdered: video.partsOrdered === true,
});

/** @hime5 med-db.catalog.first */
const FIRST = 1;

const partRow =
  (videoId: number) =>
  (part: PartInput, index: number): Omit<PartRow, "id"> => ({
    videoId,
    position: index + FIRST,
    songId: orNull(part.song),
    refVideoId: orNull(part.refVideo),
    label: orNull(part.label),
    bpm: orNull(part.bpm),
    bars: orNull(part.bars),
    startSec: orNull(part.startSec),
    endSec: orNull(part.endSec),
    note: orNull(part.note),
    comment: orNull(part.comment),
    staff: pipe(
      listOf(part.staff),
      Arr.map(({ person, role }) => ({ personId: person, role })),
    ),
  });

const numbered = (parts: readonly Omit<PartRow, "id">[]): readonly PartRow[] =>
  pipe(
    parts,
    Arr.map((part, index) => ({ ...part, id: index + FIRST })),
  );

const byId = <Row extends Readonly<{ id: number }>>(
  rows: readonly Row[],
): ReadonlyMap<number, Row> =>
  new Map(
    pipe(
      rows,
      Arr.map((row): readonly [number, Row] => [row.id, row]),
    ),
  );

const grouped = <Row>(
  rows: readonly Row[],
  keysOf: (row: Row) => readonly number[],
): ReadonlyMap<number, readonly Row[]> => {
  const groups = new Map<number, Row[]>();
  for (const row of rows) {
    for (const key of keysOf(row)) {
      Option.match(Option.fromUndefinedOr(groups.get(key)), {
        onNone: () => groups.set(key, [row]),
        onSome: (group) => group.push(row),
      });
    }
  }
  return groups;
};

const keyOf = (key: number | null): readonly number[] => Option.toArray(Option.fromNullOr(key));

/** @hime5 med-db.catalog.credited */
type Credited = CreditRow & Readonly<{ personId: number }>;

const creditedOf = (part: PartRow): readonly Credited[] =>
  pipe(
    part.staff,
    Arr.map((staff) => ({ part, role: staff.role, personId: staff.personId })),
  );

const creditsOf = (parts: readonly PartRow[]): ReadonlyMap<number, readonly CreditRow[]> =>
  grouped(pipe(parts, Arr.flatMap(creditedOf)), ({ personId }) => [personId]);

/** @hime5 med-db.catalog.named */
type Named = Readonly<{ kind: keyof PageTitles; id: number; name: string; detail: string }>;

/** @hime5 med-db.catalog.single */
const SINGLE = 1;

const qualified = (title: string, detail: string): string => `${title}（${detail}）`;

const songDetail = (song: SongRow): string =>
  Option.match(Option.fromNullOr(song.artist), {
    onNone: () => "曲",
    onSome: (artist) => `曲・${artist}`,
  });

const videoNamed = (video: VideoRow): Named => ({
  kind: "video",
  id: video.id,
  name: video.title,
  detail: VIDEO_KIND_LABEL[video.kind],
});

const songNamed = (song: SongRow): Named => ({
  kind: "song",
  id: song.id,
  name: song.title,
  detail: songDetail(song),
});

const personNamed = (person: PersonRow): Named => ({
  kind: "person",
  id: person.id,
  name: person.name,
  detail: "担当者",
});

const sharedCount = (shared: Readonly<Record<string, readonly Named[]>>, title: string): number =>
  pipe(
    Option.fromUndefinedOr(shared[title]),
    Option.match({ onNone: () => SINGLE, onSome: (same) => same.length }),
  );

const pageTitlesOf = (entries: readonly Named[]): PageTitles => {
  const shared = Arr.groupBy(entries, ({ name, detail }) => qualified(name, detail));
  const titleOf = ({ name, detail, id }: Named): string =>
    Bool.match(sharedCount(shared, qualified(name, detail)) > SINGLE, {
      onFalse: () => qualified(name, detail),
      onTrue: () => qualified(name, `${detail}・No.${id.toString()}`),
    });
  const of = (kind: keyof PageTitles): ReadonlyMap<number, string> =>
    new Map(
      pipe(
        entries,
        Arr.filter((entry) => entry.kind === kind),
        Arr.map((entry): readonly [number, string] => [entry.id, titleOf(entry)]),
      ),
    );
  return { video: of("video"), song: of("song"), person: of("person") };
};

const songRow = (song: CatalogFiles["songs"][number]): SongRow => ({
  id: song.id,
  title: song.title,
  artist: orNull(song.artist),
  url: orNull(song.url),
  genre: orNull(song.genre),
  note: orNull(song.note),
  aliases: listOf(song.aliases),
  facts: listOf(song.facts),
});

const personRow = (person: CatalogFiles["people"][number]): PersonRow => ({
  id: person.id,
  name: person.name,
  aliases: listOf(person.aliases),
});

const partsOf = (video: VideoInput): readonly Omit<PartRow, "id">[] =>
  pipe(listOf(video.parts), Arr.map(partRow(video.id)));

export const catalogOf = (files: CatalogFiles): Catalog => {
  const videos = pipe(files.videos, Arr.map(videoRow));
  const parts = numbered(pipe(files.videos, Arr.flatMap(partsOf)));
  const songs = pipe(files.songs, Arr.map(songRow));
  const people = pipe(files.people, Arr.map(personRow));
  return {
    videos,
    songs,
    people,
    parts,
    video: byId(videos),
    song: byId(songs),
    person: byId(people),
    partsOfVideo: grouped(parts, (part) => [part.videoId]),
    partsOfSong: grouped(parts, (part) => keyOf(part.songId)),
    partsQuoting: grouped(parts, (part) => keyOf(part.refVideoId)),
    creditsOf: creditsOf(parts),
    pageTitle: pageTitlesOf([
      ...pipe(videos, Arr.map(videoNamed)),
      ...pipe(songs, Arr.map(songNamed)),
      ...pipe(people, Arr.map(personNamed)),
    ]),
  };
};

export const pageTitleOf = (
  titles: ReadonlyMap<number, string>,
  id: number,
  fallback: string,
): string => Option.getOrElse(Option.fromUndefinedOr(titles.get(id)), () => fallback);

export const lookup =
  <Row>(rows: ReadonlyMap<number, Row>) =>
  (id: number): Option.Option<Row> =>
    Option.fromUndefinedOr(rows.get(id));

export const listedIn =
  <Row>(rows: ReadonlyMap<number, readonly Row[]>) =>
  (id: number): readonly Row[] =>
    Option.getOrElse(lookup(rows)(id), (): readonly Row[] => []);
