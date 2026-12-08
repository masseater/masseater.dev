import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

/** @hime5 portfolio.entry-stars.star */
const STAR = "☆";

/** @hime5 portfolio.entry-stars.star-label */
const STAR_LABEL = "スター";

/** @hime5 portfolio.entry-stars.pending-count */
const PENDING_COUNT = 0;

/** @stability experimental */
export const EntryStars = <Msg>({
  html,
  count,
}: Readonly<{ html: Html.H<Msg>; count: Option.Option<number> }>): HtmlElement<Msg, "span"> =>
  html.span
    .class(
      "text-foreground/70 font-display flex items-center gap-1 text-xs tabular-nums aria-hidden:invisible",
    )
    .attr("aria-hidden", `${Option.isNone(count)}`)
    .children(
      html.span.attr("aria-hidden", "true").children(STAR),
      html.span.class("sr-only").children(STAR_LABEL),
      String(Option.getOrElse(count, () => PENDING_COUNT)),
    );
