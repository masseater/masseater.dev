import { Array as Arr } from "effect";
import type { ReactNode } from "react";

import { VideoList } from "#/entities/video/index.ts";
import { useSong } from "#/pages/song/api/use-song.ts";
import { describeIndirect } from "#/pages/song/lib/describe.ts";
import { SectionHeading } from "#/shared/ui/section-heading.tsx";

export const IndirectUsage = (): ReactNode => {
  const { indirect } = useSong();
  return (
    Arr.isReadonlyArrayNonEmpty(indirect) && (
      <section className="flex flex-col gap-4">
        <SectionHeading title="引用を経由して使ったメドレー" count={indirect.length} />
        <VideoList section="indirect" videos={indirect} describe={describeIndirect} />
      </section>
    )
  );
};
