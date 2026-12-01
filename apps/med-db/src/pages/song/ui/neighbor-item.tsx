import type { ReactNode } from "react";

import { SongLink } from "#/entities/song/index.ts";
import { PillItem } from "#/shared/ui/pill-item.tsx";

const countLabel = (count: number): string => `×${count.toString()}`;

export const NeighborItem = ({
  id,
  title,
  count,
}: Readonly<{ id: number; title: string; count: number }>): ReactNode => (
  <PillItem>
    <SongLink id={id} title={title} />
    <span className="text-muted-foreground ml-2 text-sm tabular-nums">{countLabel(count)}</span>
  </PillItem>
);
