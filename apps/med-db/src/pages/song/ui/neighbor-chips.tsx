import { Array as Arr, pipe } from "effect";
import type { ReactNode } from "react";

import { NeighborItem } from "./neighbor-item.tsx";

type Counted = Readonly<{ id: number; title: string; count: number }>;

const EMPTY = "まだありません";

export const NeighborChips = ({
  label,
  neighbors,
}: Readonly<{ label: string; neighbors: readonly Counted[] }>): ReactNode => (
  <div className="flex flex-col gap-2">
    <h3 className="text-muted-foreground text-sm font-bold">{label}</h3>
    <ul className="flex flex-wrap gap-2" role="list">
      {pipe(
        neighbors,
        Arr.map(({ id, title, count }) => (
          <NeighborItem key={id} id={id} title={title} count={count} />
        )),
      )}
    </ul>
    {Arr.isReadonlyArrayEmpty(neighbors) && (
      <p className="text-muted-foreground text-sm">{EMPTY}</p>
    )}
  </div>
);
