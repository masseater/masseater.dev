import { Array, pipe } from "effect";
import type { ReactNode } from "react";

import { useRevealed } from "#/shared/ui/revealed.tsx";

import { VideoListItem } from "./video-list-item.tsx";
import type { VideoSummary } from "./video-list-item.tsx";

export const VideoList = <Item extends VideoSummary>({
  section,
  videos,
  describe,
}: Readonly<{
  section: string;
  videos: readonly Item[];
  describe: (item: Item) => string;
}>): ReactNode => {
  const { shown, more } = useRevealed(section, videos);
  return (
    <>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4" role="list">
        {pipe(
          shown,
          Array.map((item) => <VideoListItem key={item.id} video={item} detail={describe(item)} />),
        )}
      </ul>
      {more}
    </>
  );
};
