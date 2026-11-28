import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";

import { publishedQueries } from "#/entities/catalog/index.ts";
import type { VideoDetail } from "#/entities/catalog/index.ts";

const route = getRouteApi("/videos/$id");

export const useVideo = (): VideoDetail => {
  const { id } = route.useParams();
  return useSuspenseQuery(publishedQueries.video(id)).data;
};
