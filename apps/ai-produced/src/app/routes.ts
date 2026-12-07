import { Route } from "@effect/ui";
import { Option, Schema } from "effect";

import { songOf } from "#/entities/song/index.ts";

const SongSlug = Schema.String.check(
  Schema.makeFilter((slug: string) => Option.isSome(songOf(slug)) || `"${slug}" is not a song`),
);

/** @stability experimental */
export const AppRoute = Route.union({
  List: Route.make("/"),
  NotFound: Route.make("/404"),
  Song: Route.make("/:slug", { params: { slug: SongSlug } }),
  Unknown: Route.make("/*"),
});
