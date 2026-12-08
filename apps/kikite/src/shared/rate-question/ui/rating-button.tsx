import { Button } from "@r_masseater/react-ui/button";
import { cn } from "@r_masseater/react-ui/cn";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import type { ReactNode } from "react";
import { useCallback } from "react";

import type { Rating } from "#/shared/interview/index.ts";
import { useRate } from "#/shared/rate-question/model/rate.ts";

/** @hime5 kikite.rating-button.looks */
const LOOKS = {
  good: { Icon: ThumbsUp, label: "聞いてほしかった" },
  off: { Icon: ThumbsDown, label: "ずれている" },
} as const;

export const RatingButton = ({
  id,
  current,
  value,
}: Readonly<{ id: number; current: Rating; value: keyof typeof LOOKS }>): ReactNode => {
  const rate = useRate(id);
  const onClick = useCallback(() => {
    rate(value);
  }, [rate, value]);
  const { Icon, label } = LOOKS[value];
  const active = current === value;
  return (
    <Button
      variant="ghost"
      className={cn("text-muted-foreground/60", active && "text-foreground")}
      size="icon-xs"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onClick}
    >
      <Icon />
    </Button>
  );
};
