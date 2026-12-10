import { Array as Arr, Effect, Number, Option, Order, pipe, String as Str } from "effect";

import { fromCatalog } from "#/catalog/index.server.ts";
import { listedIn, lookup, pageTitleOf } from "#/catalog/index.ts";
import type { Catalog, PartRow, StaffRole, VideoRow } from "#/catalog/index.ts";

/** @hime5 med-db.video.server.titled */
type Titled = Readonly<{ id: number; title: string }>;

type Card = Pick<VideoRow, "id" | "title" | "kind" | "thumbnailUrl">;

/** @hime5 med-db.video.server.shown-part */
type ShownPart = Readonly<{
  id: number;
  position: number;
  label: string | null;
  bpm: string | null;
  bars: string | null;
  startSec: number | null;
  note: string | null;
  comment: string | null;
  song: Titled | null;
  refVideo: Titled | null;
  staff: readonly Readonly<{ role: StaffRole; person: Readonly<{ id: number; name: string }> }>[];
}>;

/** @hime5 med-db.video.server.shown-video */
type ShownVideo = Omit<VideoRow, "partsOrdered"> &
  Readonly<{ pageTitle: string; parts: readonly ShownPart[]; quotedBy: readonly Card[] }>;

const byTitle = Order.make<Readonly<{ title: string }>>((left, right) =>
  Number.sign(pipe(left.title, Str.localeCompare(right.title))),
);

const byPosition = Order.mapInput(Order.Number, ({ position }: PartRow) => position);

const titled = <Row extends Titled>(
  rows: ReadonlyMap<number, Row>,
  id: number | null,
): Titled | null =>
  pipe(
    Option.fromNullOr(id),
    Option.flatMap(lookup(rows)),
    Option.map((row) => ({ id: row.id, title: row.title })),
    Option.getOrNull,
  );

const staffOf = (catalog: Catalog, part: PartRow): ShownPart["staff"] =>
  pipe(
    part.staff,
    Arr.flatMap(({ personId, role }) =>
      pipe(
        lookup(catalog.person)(personId),
        Option.map((person) => ({ role, person: { id: person.id, name: person.name } })),
        Option.toArray,
      ),
    ),
  );

const shownPart =
  (catalog: Catalog) =>
  (part: PartRow): ShownPart => ({
    id: part.id,
    position: part.position,
    label: part.label,
    bpm: part.bpm,
    bars: part.bars,
    startSec: part.startSec,
    note: part.note,
    comment: part.comment,
    song: titled(catalog.song, part.songId),
    refVideo: titled(catalog.video, part.refVideoId),
    staff: staffOf(catalog, part),
  });

const cardOf = ({ id, title, kind, thumbnailUrl }: VideoRow): Card => ({
  id,
  title,
  kind,
  thumbnailUrl,
});

const quotedBy = (catalog: Catalog, id: number): readonly Card[] => {
  const quoting = pipe(
    listedIn(catalog.partsQuoting)(id),
    Arr.map(({ videoId }) => videoId),
    Arr.dedupe,
    Arr.flatMap((videoId) => Option.toArray(lookup(catalog.video)(videoId))),
    Arr.map(cardOf),
  );
  return Arr.sort(quoting, byTitle);
};

const partsOf = (catalog: Catalog, id: number): readonly ShownPart[] => {
  const parts = Arr.sort(listedIn(catalog.partsOfVideo)(id), byPosition);
  return pipe(parts, Arr.map(shownPart(catalog)));
};

const videoIn =
  (id: number) =>
  (catalog: Catalog): Option.Option<ShownVideo> =>
    pipe(
      lookup(catalog.video)(id),
      Option.map((video) => ({
        id: video.id,
        title: video.title,
        kind: video.kind,
        videoId: video.videoId,
        url: video.url,
        uploader: video.uploader,
        publishedAt: video.publishedAt,
        thumbnailUrl: video.thumbnailUrl,
        comment: video.comment,
        pageTitle: pageTitleOf(catalog.pageTitle.video, video.id, video.title),
        parts: partsOf(catalog, id),
        quotedBy: quotedBy(catalog, id),
      })),
    );

export const getVideo = Effect.fn("catalog.video")(function* getVideo(id: number) {
  return yield* fromCatalog(videoIn(id));
});
