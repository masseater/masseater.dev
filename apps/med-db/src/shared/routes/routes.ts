import { Route } from "@effect/ui";
import { CONSENT_SEARCH } from "@masseater.dev/owner-auth/ui";
import { Schema } from "effect";

import { video } from "#/shared/db/index.ts";
import { Keyword } from "#/shared/lib/text-search.ts";

const Id = { id: Schema.Int };

const KeywordSearch = { keyword: Schema.optional(Keyword) };

const VideoKind = Schema.Literals(video.kind.enumValues);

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
  SignIn: Route.make("/admin/sign-in"),
  Register: Route.make("/admin/register"),
  Consent: Route.make("/mcp/consent", { search: CONSENT_SEARCH }),
  NotFound: Route.make("/*"),
});

/** @stability experimental */
export type AppRouteType = typeof AppRoute.Type;
