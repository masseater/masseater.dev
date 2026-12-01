import { Array as Arr } from "effect";
import type { ReactNode } from "react";

import { VideoList } from "#/entities/video/index.ts";
import { useVideo } from "#/pages/video/api/use-video.ts";
import { SectionHeading } from "#/shared/ui/section-heading.tsx";

const nothing = (): string => "";

export const QuotedBy = (): ReactNode => {
  const video = useVideo();
  return (
    Arr.isReadonlyArrayNonEmpty(video.quotedBy) && (
      <section className="flex flex-col gap-4">
        <SectionHeading title="このメドレーを引用しているメドレー" count={video.quotedBy.length} />
        <VideoList section="quoted-by" videos={video.quotedBy} describe={nothing} />
      </section>
    )
  );
};
