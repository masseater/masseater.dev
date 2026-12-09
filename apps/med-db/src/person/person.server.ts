import { Array as Arr, Effect, Number, Option, Order, pipe, String as Str } from "effect";

import { fromCatalog } from "#/catalog/index.server.ts";
import { listedIn, lookup, pageTitleOf } from "#/catalog/index.ts";
import type { Catalog, CreditRow, PersonRow, StaffRole, VideoRow } from "#/catalog/index.ts";

/** @hime5 med-db.person.server.credit */
type Credit = Readonly<{
  role: StaffRole;
  part: Readonly<{
    id: number;
    position: number;
    label: string | null;
    song: Readonly<{ id: number; title: string }> | null;
    video: Pick<VideoRow, "id" | "title" | "kind" | "thumbnailUrl">;
  }>;
}>;

/** @hime5 med-db.person.server.shown-person */
type ShownPerson = PersonRow & Readonly<{ pageTitle: string; credits: readonly Credit[] }>;

const byLocale = Order.make<string>((self, that) =>
  Number.sign(pipe(self, Str.localeCompare(that))),
);

const byVideoThenPosition = Order.combine(
  Order.mapInput(byLocale, ({ part }: Credit) => part.video.title),
  Order.mapInput(Order.Number, ({ part }: Credit) => part.position),
);

const songOf = (catalog: Catalog, songId: number | null): Credit["part"]["song"] =>
  pipe(
    Option.fromNullOr(songId),
    Option.flatMap(lookup(catalog.song)),
    Option.map((song) => ({ id: song.id, title: song.title })),
    Option.getOrNull,
  );

const shownCredit =
  (catalog: Catalog) =>
  ({ part, role }: CreditRow): readonly Credit[] =>
    pipe(
      lookup(catalog.video)(part.videoId),
      Option.map(({ id, title, kind, thumbnailUrl }) => ({
        role,
        part: {
          id: part.id,
          position: part.position,
          label: part.label,
          song: songOf(catalog, part.songId),
          video: { id, title, kind, thumbnailUrl },
        },
      })),
      Option.toArray,
    );

const creditsOf = (catalog: Catalog, id: number): readonly Credit[] => {
  const credits = pipe(listedIn(catalog.creditsOf)(id), Arr.flatMap(shownCredit(catalog)));
  return Arr.sort(credits, byVideoThenPosition);
};

const personIn =
  (id: number) =>
  (catalog: Catalog): Option.Option<ShownPerson> =>
    pipe(
      lookup(catalog.person)(id),
      Option.map((person) => ({
        id: person.id,
        name: person.name,
        aliases: person.aliases,
        pageTitle: pageTitleOf(catalog.pageTitle.person, person.id, person.name),
        credits: creditsOf(catalog, id),
      })),
    );

export const getPerson = Effect.fn("catalog.person")(function* getPerson(id: number) {
  return yield* fromCatalog(personIn(id));
});
