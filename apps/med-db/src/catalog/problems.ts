import { Array as Arr, HashSet, Option, Record as Rec, pipe } from "effect";

import type { CatalogFiles } from "./files.ts";

/** @hime5 med-db.problems.ids */
type Ids = HashSet.HashSet<number>;

type Video = CatalogFiles["videos"][number];

type Part = NonNullable<Video["parts"]>[number];

/** @hime5 med-db.problems.known */
interface Known {
  readonly videos: Ids;
  readonly songs: Ids;
  readonly people: Ids;
}

/** @hime5 med-db.problems.single */
const SINGLE = 1;

/** @hime5 med-db.problems.no-staff */
const NO_STAFF: NonNullable<Part["staff"]> = [];

/** @hime5 med-db.problems.no-parts */
const NO_PARTS: NonNullable<Video["parts"]> = [];

const idsOf = (rows: readonly Readonly<{ id: number }>[]): Ids =>
  pipe(
    rows,
    Arr.map(({ id }) => id),
    HashSet.fromIterable,
  );

const missing = (
  ids: Ids,
  id: number | undefined,
  describe: (found: number) => string,
): readonly string[] =>
  pipe(
    Option.fromUndefinedOr(id),
    Option.filter((found) => !HashSet.has(ids, found)),
    Option.map(describe),
    Option.toArray,
  );

const named =
  (at: string, field: string) =>
  (id: number): string =>
    `${at} names ${field} ${id.toString()}, which has no file.`;

const partProblems =
  (known: Known, video: Video) =>
  (part: Part, index: number): readonly string[] => {
    const at = `data/videos/${video.id.toString()}.json parts[${index.toString()}]`;
    const staff = Option.getOrElse(Option.fromUndefinedOr(part.staff), () => NO_STAFF);
    return [
      ...missing(known.songs, part.song, named(at, "song")),
      ...missing(known.videos, part.refVideo, named(at, "refVideo")),
      ...pipe(
        staff,
        Arr.flatMap(({ person }) => missing(known.people, person, named(at, "person"))),
      ),
    ];
  };

const videoProblems =
  (known: Known) =>
  (video: Video): readonly string[] =>
    pipe(
      Option.getOrElse(Option.fromUndefinedOr(video.parts), () => NO_PARTS),
      Arr.flatMap(partProblems(known, video)),
    );

const fileList = (same: CatalogFiles["people"]): string =>
  pipe(
    same,
    Arr.map(({ id }) => `data/people/${id.toString()}.json`),
    Arr.join(", "),
  );

const duplicateNames = (people: CatalogFiles["people"]): readonly string[] =>
  pipe(
    Arr.groupBy(people, ({ name }) => name),
    Rec.toEntries,
    Arr.filter(([, same]) => same.length > SINGLE),
    Arr.map(
      ([name, same]) => `${fileList(same)} share the name ${name}. Merge them into one person.`,
    ),
  );

export const catalogProblems = (files: CatalogFiles): readonly string[] => {
  const known = {
    videos: idsOf(files.videos),
    songs: idsOf(files.songs),
    people: idsOf(files.people),
  };
  return [
    ...pipe(files.videos, Arr.flatMap(videoProblems(known))),
    ...duplicateNames(files.people),
  ];
};
