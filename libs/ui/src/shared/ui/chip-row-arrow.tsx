import { useCallback } from "react";
import type { MouseEvent, ReactNode } from "react";

import { Chevron } from "./chevron.tsx";

export type ChipSide = "start" | "end";

const PATHS = { start: "m15 6-6 6 6 6", end: "m9 6 6 6-6 6" } as const;

const BUTTON =
  "bg-background text-foreground hover:bg-muted border-border grid size-8 cursor-pointer place-items-center rounded-full border shadow-xs";

export const ChipRowArrow = ({
  side,
  onMove,
}: Readonly<{
  side: ChipSide;
  onMove: (side: ChipSide, origin: HTMLElement) => void;
}>): ReactNode => {
  const move = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      onMove(side, event.currentTarget);
    },
    [onMove, side],
  );
  return (
    <span data-side={side} data-slot="chip-arrow">
      <button aria-hidden="true" className={BUTTON} onClick={move} tabIndex={-1} type="button">
        <Chevron path={PATHS[side]} />
      </button>
    </span>
  );
};
