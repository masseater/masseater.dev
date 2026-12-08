import { ThumbsDown, ThumbsUp } from "lucide-react";
import type { ReactNode } from "react";

/** @hime5 kikite.strategy-heading.strategy */
const STRATEGY = "聞き方";

/** @hime5 kikite.strategy-heading.asked */
const ASKED = "聞いた";

/** @hime5 kikite.strategy-heading.good */
const GOOD = "聞いてほしかった";

/** @hime5 kikite.strategy-heading.off */
const OFF = "ずれている";

export const StrategyHeading = (): ReactNode => (
  <tr>
    <th scope="col" className="text-left font-normal">
      {STRATEGY}
    </th>
    <th scope="col" className="text-right font-normal">
      {ASKED}
    </th>
    <th scope="col">
      <ThumbsUp aria-hidden="true" className="ml-auto size-4" />
      <span className="sr-only">{GOOD}</span>
    </th>
    <th scope="col">
      <ThumbsDown aria-hidden="true" className="ml-auto size-4" />
      <span className="sr-only">{OFF}</span>
    </th>
  </tr>
);
