import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Array, pipe } from "effect";
import type { ReactNode } from "react";

import { filterVideos, publishedQueries } from "#/entities/catalog/index.ts";
import { VideoList } from "#/entities/video/index.ts";

const route = getRouteApi("/videos/");

const describe = ({
  uploader,
  partCount,
}: Readonly<{ uploader: string | null; partCount: number }>): string =>
  pipe([uploader ?? "", `${partCount.toString()} パート`], Array.filter(Boolean), Array.join("・"));

export const VideoResults = (): ReactNode => {
  const filter = route.useSearch();
  const { data: videos } = useSuspenseQuery({
    ...publishedQueries.videos,
    select: filterVideos(filter),
  });
  return <VideoList section="videos" videos={videos} describe={describe} />;
};
