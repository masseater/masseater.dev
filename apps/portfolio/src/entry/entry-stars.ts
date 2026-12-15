import { formatNumber } from "@masseater.dev/plover";
import { Cluster, Text, VisuallyHidden } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";

/** @hime5 portfolio.entry-stars.star */
const STAR = "☆";

/** @stability experimental */
export const EntryStars = <Msg>({
  html,
  count,
}: Readonly<{ html: Html.H<Msg>; count: Option.Option<number> }>): HtmlElement<Msg, "span"> =>
  pipe(
    count,
    Option.match({
      onNone: () => html.span,
      onSome: (found) =>
        Text(Cluster(html.span, { gap: "xs", nowrap: true }), {
          size: "xs",
          quiet: true,
          numeric: true,
        }).children(
          html.span.attr("aria-hidden", "true").children(STAR),
          VisuallyHidden(html.span).children(messages.text("star")),
          formatNumber(found),
        ),
    }),
  );
