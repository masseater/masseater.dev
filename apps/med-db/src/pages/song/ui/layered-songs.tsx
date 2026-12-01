import { Array as Arr } from "effect";
import type { ReactNode } from "react";

import { useSong } from "#/pages/song/api/use-song.ts";
import { SectionHeading } from "#/shared/ui/section-heading.tsx";

import { NeighborChips } from "./neighbor-chips.tsx";

const TITLE = "重ねて使われている曲";

export const LayeredSongs = (): ReactNode => {
  const { neighbors } = useSong();
  return (
    Arr.isReadonlyArrayNonEmpty(neighbors.layered) && (
      <section className="flex flex-col gap-4">
        <SectionHeading title={TITLE} count={neighbors.layered.length} />
        <NeighborChips label="同じ時間に流れている曲" neighbors={neighbors.layered} />
      </section>
    )
  );
};
