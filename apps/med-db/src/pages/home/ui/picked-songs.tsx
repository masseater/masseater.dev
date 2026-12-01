import { Array as Arr, pipe } from "effect";
import type { ReactNode } from "react";

import { SongLink } from "#/entities/song/index.ts";
import { usePickedSongs } from "#/pages/home/api/pickup.ts";
import { PillItem } from "#/shared/ui/pill-item.tsx";

export const PickedSongs = (): ReactNode => (
  <ul className="flex flex-wrap gap-2" role="list">
    {pipe(
      usePickedSongs(),
      Arr.map(({ id, title }) => (
        <PillItem key={id}>
          <SongLink id={id} title={title} />
        </PillItem>
      )),
    )}
  </ul>
);
