import { cn } from "@r_masseater/react-ui/cn";
import type { ReactNode } from "react";

import { useAsking, useHearing, useListening } from "#/interview/index.ts";

import { LOOKS, ringStateOf } from "./ring-look.ts";
import type { RingState } from "./ring-look.ts";

/**
 * @hime5 kikite.ring.ring-size
 * @hime5-distinct the ring has only a small inline form and a large centered form, unrelated to the spacing scale of plover
 */
export type RingSize = "sm" | "lg";

/** @hime5 kikite.ring.sizes */
const SIZES: Readonly<Record<RingSize, string>> = {
  sm: "size-8 border-2 [&_svg]:size-4",
  lg: "size-24 border-4 [&_svg]:size-9",
};

/** @hime5 kikite.ring.spinners */
const SPINNERS: Readonly<Record<RingSize, string>> = {
  sm: "border-2",
  lg: "border-4",
};

/** @hime5 kikite.ring.halos */
const HALOS: Readonly<Record<RingState, string>> = {
  listening: "ring-4 ring-muted",
  hearing: "ring-12 ring-primary/15",
  thinking: "border-muted",
  typing: "border-dashed border-muted-foreground/60 text-muted-foreground",
  paused: "border-dashed border-muted-foreground/60 text-muted-foreground",
  deaf: "border-dashed border-muted-foreground/60 text-muted-foreground",
};

export const Ring = ({ size }: Readonly<{ size: RingSize }>): ReactNode => {
  const state = ringStateOf({
    listening: useListening(),
    asking: useAsking(),
    hearing: useHearing(),
  });
  const { Icon, label } = LOOKS[state];
  return (
    <span
      title={label}
      className={cn(
        "border-foreground relative flex shrink-0 items-center justify-center rounded-full transition-all duration-300",
        SIZES[size],
        HALOS[state],
      )}
    >
      {state === "thinking" && (
        <span
          className={cn(
            "border-t-foreground absolute -inset-px animate-spin rounded-full border-x-transparent border-b-transparent",
            SPINNERS[size],
          )}
        />
      )}
      <Icon aria-label={label} />
    </span>
  );
};
