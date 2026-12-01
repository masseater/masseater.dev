import { Array as Arr, Option, pipe, String as Str } from "effect";

import type {
  PersonSummary,
  SongSummary,
  VideoSummary,
} from "#/entities/catalog/model/published.ts";
import type { VideoFilter } from "#/entities/video/@x/catalog.ts";
import type { TextFilter } from "#/shared/lib/text-search.ts";

const keywordOf = (raw: string | undefined): Option.Option<string> =>
  pipe(
    Option.fromUndefinedOr(raw),
    Option.map((value) => Str.toLowerCase(Str.trim(value))),
    Option.filter(Str.isNonEmpty),
  );

const contains =
  (keyword: string) =>
  (text: string | null): boolean =>
    pipe(
      Option.fromNullishOr(text),
      Option.exists((value) => Str.includes(keyword)(Str.toLowerCase(value))),
    );

const matching =
  <Row>(fields: (row: Row) => readonly (string | null)[]) =>
  (raw: string | undefined) =>
  (rows: readonly Row[]): readonly Row[] =>
    Option.match(keywordOf(raw), {
      onNone: () => rows,
      onSome: (keyword) =>
        pipe(
          rows,
          Arr.filter((row) => pipe(fields(row), Arr.some(contains(keyword)))),
        ),
    });

const videosMatching = matching<VideoSummary>((row) => [row.title, row.videoId, row.uploader]);

const songsMatching = matching<SongSummary>((row) => [row.title, row.artist, ...row.aliases]);

const peopleMatching = matching<PersonSummary>((row) => [row.name, ...row.aliases]);

export const filterVideos =
  (filter: VideoFilter) =>
  (rows: readonly VideoSummary[]): readonly VideoSummary[] =>
    pipe(videosMatching(filter.keyword)(rows), (found) =>
      Option.match(Option.fromUndefinedOr(filter.kind), {
        onNone: () => found,
        onSome: (kind) =>
          pipe(
            found,
            Arr.filter((row) => row.kind === kind),
          ),
      }),
    );

export const filterSongs = (
  filter: TextFilter,
): ((rows: readonly SongSummary[]) => readonly SongSummary[]) => songsMatching(filter.keyword);

export const filterPeople = (
  filter: TextFilter,
): ((rows: readonly PersonSummary[]) => readonly PersonSummary[]) => peopleMatching(filter.keyword);
