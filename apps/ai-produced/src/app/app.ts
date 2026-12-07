import { FailedPage } from "@masseater.dev/effect-ui";
import { pages, routed } from "@masseater.dev/plover";
import type { PageHead } from "@masseater.dev/plover";
import { portfolio } from "@r_masseater/masseater-utils/ui/portfolio";
import { Array as Arr, Option, pipe } from "effect";

import { songOf, songs } from "#/entities/song/index.ts";
import { NOT_FOUND_TITLE, NotFoundView } from "#/pages/not-found/index.ts";
import { SongListView } from "#/pages/song-list/index.ts";
import { SongView } from "#/pages/song/index.ts";
import { BASE_PATH, site } from "#/shared/config/index.ts";

import { AppRoute } from "./routes.ts";

type AppRouteType = typeof AppRoute.Type;

const SITE = {
  name: site.name,
  lang: "ja",
  themeColor: "#ffffff",
  colorScheme: "light",
} as const;

const NOT_FOUND_HEAD: PageHead = { title: NOT_FOUND_TITLE, description: site.description };

const headOf = (route: AppRouteType): PageHead =>
  AppRoute.match(route, {
    List: () => ({ title: site.name, description: site.description }),
    Song: ({ params }) =>
      Option.match(songOf(params.slug), {
        onNone: () => NOT_FOUND_HEAD,
        onSome: ({ title, description }) => ({ title, description }),
      }),
    NotFound: () => NOT_FOUND_HEAD,
    Unknown: () => NOT_FOUND_HEAD,
  });

const App = routed(AppRoute, (html, route) =>
  AppRoute.match(route, {
    List: () => SongListView(html),
    Song: ({ params }) =>
      Option.match(songOf(params.slug), {
        onNone: () => NotFoundView(html),
        onSome: ({ slug, title }) => SongView({ html, slug, title }),
      }),
    NotFound: () => NotFoundView(html),
    Unknown: () => NotFoundView(html),
  }),
);

/** @stability experimental */
export const app = pages({
  root: App,
  routes: AppRoute,
  site: SITE,
  head: headOf,
  error: FailedPage,
  visibility: { origin: portfolio.url, image: `${BASE_PATH}/og.png`, indexed: false },
  published: true,
  csp: { worker: ["blob:"] },
  prerender: [
    AppRoute.print(AppRoute.List()),
    ...pipe(
      songs,
      Arr.map(({ slug }) => AppRoute.print(AppRoute.Song({ params: { slug } }))),
    ),
  ],
});
