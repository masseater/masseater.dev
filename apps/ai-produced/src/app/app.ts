import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { page, pages } from "@masseater.dev/plover";
import type { PageHead } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";

import { NOT_FOUND_TITLE, NotFoundView } from "#/features/not-found/index.ts";
import { SongListPage } from "#/features/song-list/index.ts";
import { SongPage } from "#/features/song/index.ts";
import { BASE_PATH, site } from "#/shared/config/index.ts";
import { songOf, songs } from "#/shared/song/index.ts";

import { AppRoute } from "./routes.ts";

/** @hime5 ai-produced.app.not-found-head */
const NOT_FOUND_HEAD: PageHead = { title: NOT_FOUND_TITLE, description: site.description };

/** @hime5 ai-produced.app.app @stability experimental */
export const app = pages(AppRoute, {
  pages: {
    List: page(SongListPage, {
      head: () => ({ title: site.name, description: site.description }),
    }),
    Song: page(SongPage, {
      props: ({ params }) => ({ slug: params.slug }),
      found: ({ params }) => Option.isSome(songOf(params.slug)),
      head: ({ params }) =>
        Option.match(songOf(params.slug), {
          onNone: () => NOT_FOUND_HEAD,
          onSome: ({ title, description }) => ({ title, description }),
        }),
    }),
  },
  notFound: { head: NOT_FOUND_HEAD, view: NotFoundView },
  ...pathSitePages({ basePath: BASE_PATH, name: site.name, indexed: false }),
  csp: { worker: ["blob:"] },
  prerender: [
    AppRoute.print(AppRoute.List()),
    ...pipe(
      songs,
      Arr.map(({ slug }) => AppRoute.print(AppRoute.Song({ params: { slug } }))),
    ),
  ],
});
