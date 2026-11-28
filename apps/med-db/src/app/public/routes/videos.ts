import { createRoute } from "@tanstack/react-router";
import { Schema } from "effect";

import { headOf, listMetas, videoMeta } from "#/entities/catalog/index.ts";
import { VideoSearch } from "#/entities/video/index.ts";
import { VideoPage, loadVideoPage } from "#/pages/video/index.ts";
import { VideosPage, loadVideosPage } from "#/pages/videos/index.ts";
import { idParams } from "#/shared/lib/id-params.ts";

import { headFrom, rootRoute } from "./root.ts";

const videosRoute = createRoute({ getParentRoute: () => rootRoute, path: "videos" });

const videosIndexRoute = createRoute({
  getParentRoute: () => videosRoute,
  path: "/",
  validateSearch: Schema.toStandardSchemaV1(VideoSearch),
  loader: ({ context }) => loadVideosPage(context.queryClient),
  head: () => headOf(listMetas.videos),
  component: VideosPage,
});

const videoRoute = createRoute({
  getParentRoute: () => videosRoute,
  path: "$id",
  params: idParams,
  loader: ({ context, params }) =>
    loadVideoPage({ queryClient: context.queryClient, id: params.id }),
  head: headFrom(videoMeta),
  component: VideoPage,
});

export const videosTree = videosRoute.addChildren([videosIndexRoute, videoRoute]);
