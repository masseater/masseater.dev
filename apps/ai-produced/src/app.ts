import { pathSitePages, pathSiteTheme } from "@masseater.dev/cloudflare-account/path-site-pages";
import { page, pages, verbatim } from "@masseater.dev/plover";
import type { PageHead } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";

import { BASE_PATH, site } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { NotFoundView } from "#/not-found/index.ts";
import { SongListPage } from "#/song-list/index.ts";
import { SongPage } from "#/song-page/index.ts";
import { songOf, songs } from "#/song/index.ts";

import { AppRoute } from "./routes.ts";

const notFoundHead = (): PageHead => ({
  title: messages.text("notFound"),
  description: messages.text("description"),
});

/**
 * @hime5 ai-produced.app.app
 * @stability experimental
 */
export const app = pages(AppRoute, {
  pages: {
    List: page(SongListPage, {
      head: () => ({ title: verbatim(site.name), description: messages.text("description") }),
    }),
    Song: page(SongPage, {
      props: ({ params }) => ({ slug: params.slug }),
      found: ({ params }) => Option.isSome(songOf(params.slug)),
      head: ({ params }) =>
        Option.match(songOf(params.slug), {
          onNone: notFoundHead,
          onSome: ({ title, description }) => ({
            title: verbatim(title),
            description: verbatim(description),
          }),
        }),
    }),
  },
  notFound: { head: notFoundHead, view: NotFoundView },
  i18n: messages,
  theme: pathSiteTheme,
  ...pathSitePages({
    basePath: BASE_PATH,
    name: site.name,
    indexed: false,
    routes: ["/", "/:slug"],
  }),
  csp: { worker: ["blob:"] },
  prerender: [
    AppRoute.print(AppRoute.List()),
    ...pipe(
      songs,
      Arr.map(({ slug }) => AppRoute.print(AppRoute.Song({ params: { slug } }))),
    ),
  ],
});
