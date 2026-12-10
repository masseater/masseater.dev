import { Option, Schema } from "effect";
import { Route } from "effect/ui";

import { songOf } from "#/song/index.ts";

/** @hime5 ai-produced.routes.song-slug */
const SongSlug = Schema.String.check(
  Schema.makeFilter((slug: string) => Option.isSome(songOf(slug)) || `"${slug}" is not a song`),
);

/**
 * @hime5 ai-produced.routes.app-route
 * @stability experimental
 */
export const AppRoute = Route.union({
  List: Route.make("/"),
  Song: Route.make("/:slug", { params: { slug: SongSlug } }),
  Unknown: Route.make("/*"),
});
