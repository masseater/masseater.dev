import { Array as Arr, Boolean as Bool, Option, pipe, String as Str } from "effect";

import type { PersonDetail, SongDetail, VideoDetail } from "#/entities/catalog/model/published.ts";
import { VIDEO_KIND_LABEL } from "#/entities/video/@x/catalog.ts";
import { SITE_DESCRIPTION, SITE_NAME } from "#/shared/config/index.ts";

export type PageMeta = Readonly<{
  path: string;
  title: string;
  description: string;
  image: Option.Option<string>;
}>;

const SONGS_IN_DESCRIPTION = 5;

const titled = (name: string): string => `${name} | ${SITE_NAME}`;

const joined = (parts: readonly Option.Option<string>[]): string =>
  pipe(parts, Arr.getSomes, Arr.filter(Str.isNonEmpty), Arr.join("・"));

const when = (condition: boolean, text: () => string): Option.Option<string> =>
  Bool.match(condition, { onTrue: () => Option.some(text()), onFalse: () => Option.none() });

export const homeMeta: PageMeta = {
  path: "/",
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  image: Option.none(),
};

const listMeta = (path: string, name: string, description: string): PageMeta => ({
  path,
  title: titled(name),
  description,
  image: Option.none(),
});

export const listMetas = {
  videos: listMeta("/videos", "メドレー", "登録されているメドレー・合作の一覧です。"),
  songs: listMeta(
    "/songs",
    "曲",
    "素材として使われた曲の一覧です。使われた本数の多い順に並びます。",
  ),
  people: listMeta("/people", "担当者", "パートを担当した人の一覧です。"),
  search: listMeta("/search", "検索", SITE_DESCRIPTION),
} as const;

export const videoMeta = (video: VideoDetail): PageMeta => {
  const songs = pipe(
    video.parts,
    Arr.flatMap((part) => Option.toArray(Option.fromNullishOr(part.song))),
    Arr.map((song) => song.title),
    Arr.dedupe,
  );
  const listed = pipe(Arr.take(songs, SONGS_IN_DESCRIPTION), Arr.join("、"));
  const more = Option.getOrElse(
    when(songs.length > SONGS_IN_DESCRIPTION, () => " ほか"),
    () => "",
  );
  return {
    path: `/videos/${video.id.toString()}`,
    title: titled(video.title),
    description: joined([
      Option.some(VIDEO_KIND_LABEL[video.kind]),
      Option.fromNullishOr(video.uploader),
      Option.some(`${video.parts.length.toString()} パート`),
      when(Arr.isReadonlyArrayNonEmpty(songs), () => `${listed}${more}`),
    ]),
    image: Option.fromNullishOr(video.thumbnailUrl),
  };
};

export const songMeta = (song: SongDetail): PageMeta => ({
  path: `/songs/${song.id.toString()}`,
  title: titled(song.title),
  description: joined([
    Option.fromNullishOr(song.artist),
    Option.some(`${song.direct.length.toString()} 本のメドレーで使用`),
    when(
      Arr.isReadonlyArrayNonEmpty(song.indirect),
      () => `引用を含め ${(song.direct.length + song.indirect.length).toString()} 本`,
    ),
  ]),
  image: pipe(
    Arr.head(song.direct),
    Option.flatMap((use) => Option.fromNullishOr(use.thumbnailUrl)),
  ),
});

export const personMeta = (person: PersonDetail): PageMeta => ({
  path: `/people/${person.id.toString()}`,
  title: titled(person.name),
  description: `${person.credits.length.toString()} パートを担当`,
  image: Option.none(),
});

export interface PageHead {
  meta: ({ title: string } | { name: string; content: string })[];
}

export const NO_HEAD: PageHead = { meta: [] };

export const headOf = (meta: PageMeta): PageHead => ({
  meta: [{ title: meta.title }, { name: "description", content: meta.description }],
});
