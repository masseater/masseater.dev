import type { ReactNode } from "react";

import { useSong } from "#/pages/song/api/use-song.ts";
import { SectionHeading } from "#/shared/ui/section-heading.tsx";

import { NeighborChips } from "./neighbor-chips.tsx";

const TITLE = "この曲の前後で使われている曲";

export const AdjacentSongs = (): ReactNode => {
  const { neighbors } = useSong();
  return (
    <section className="flex flex-col gap-4">
      <SectionHeading title={TITLE} />
      <p className="text-muted-foreground text-sm">
        {`曲順が分かるメドレー ${neighbors.orderedVideos.toString()} 本から数えています。`}
      </p>
      <div className="grid gap-6 sm:grid-cols-2">
        <NeighborChips label="直前" neighbors={neighbors.before} />
        <NeighborChips label="直後" neighbors={neighbors.after} />
      </div>
    </section>
  );
};
