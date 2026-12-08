import { Schema } from "effect";
import { Route } from "effect/ui";

import { VIDEO_KINDS } from "#/shared/catalog/index.ts";
import { Keyword } from "#/shared/lib/text-search.ts";

/** @hime5 med-db.routes.id */
const Id = { id: Schema.Int };

/** @hime5 med-db.routes.keyword-search */
const KeywordSearch = { keyword: Schema.optional(Keyword) };

const VideoKind = Schema.Literals(VIDEO_KINDS);

/** @hime5 med-db.routes.video-search */
const VideoSearch = { ...KeywordSearch, kind: Schema.optional(VideoKind) };

/** @stability experimental */
export const AppRoute = Route.union({
  Home: Route.make("/"),
  Search: Route.make("/search", { search: KeywordSearch }),
  Videos: Route.make("/videos", { search: VideoSearch }),
  Video: Route.make("/videos/:id", { params: Id }),
  Songs: Route.make("/songs", { search: KeywordSearch }),
  Song: Route.make("/songs/:id", { params: Id }),
  People: Route.make("/people", { search: KeywordSearch }),
  Person: Route.make("/people/:id", { params: Id }),
  NotFound: Route.make("/*"),
});

/** @stability experimental */
export type AppRouteType = typeof AppRoute.Type;
