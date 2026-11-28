import { createRoute } from "@tanstack/react-router";

import { headOf, listMetas, songMeta } from "#/entities/catalog/index.ts";
import { SongPage, loadSongPage } from "#/pages/song/index.ts";
import { SongsPage, loadSongsPage } from "#/pages/songs/index.ts";
import { idParams } from "#/shared/lib/id-params.ts";

import { headFrom, rootRoute, textSearch } from "./root.ts";

const songsRoute = createRoute({ getParentRoute: () => rootRoute, path: "songs" });

const songsIndexRoute = createRoute({
  getParentRoute: () => songsRoute,
  path: "/",
  validateSearch: textSearch,
  loader: ({ context }) => loadSongsPage(context.queryClient),
  head: () => headOf(listMetas.songs),
  component: SongsPage,
});

const songRoute = createRoute({
  getParentRoute: () => songsRoute,
  path: "$id",
  params: idParams,
  loader: ({ context, params }) =>
    loadSongPage({ queryClient: context.queryClient, id: params.id }),
  head: headFrom(songMeta),
  component: SongPage,
});

export const songsTree = songsRoute.addChildren([songsIndexRoute, songRoute]);
