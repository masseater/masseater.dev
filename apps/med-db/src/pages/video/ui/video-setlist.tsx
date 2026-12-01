import { Array as Arr } from "effect";
import type { ReactNode } from "react";

import { Setlist } from "#/entities/part/index.ts";
import { useVideo } from "#/pages/video/api/use-video.ts";

const EMPTY = "このメドレーのセトリはまだ登録されていません。";

export const VideoSetlist = (): ReactNode => {
  const video = useVideo();
  return Arr.match(video.parts, {
    onEmpty: () => (
      <p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center">
        {EMPTY}
      </p>
    ),
    onNonEmpty: (parts) => <Setlist source={video} parts={parts} />,
  });
};
