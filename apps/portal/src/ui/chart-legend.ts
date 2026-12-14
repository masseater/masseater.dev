import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";

/**
 * @hime5 portal.ui.chart-legend.legend-item
 * @stability experimental
 */
export type LegendItem = Readonly<{ key: string; label: LocalizedText; swatch: string }>;

/** @stability experimental */
export const ChartLegend = <Msg>({
  html,
  items,
}: Readonly<{ html: Html.H<Msg>; items: readonly LegendItem[] }>): HtmlElement<Msg, "ul"> =>
  html.ul
    .class("text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs")
    .attrs({ "aria-label": messages.text("legend"), role: "list" })
    .children(
      pipe(
        items,
        Arr.map((item) =>
          html.li
            .key(item.key)
            .class("flex items-center gap-1.5")
            .children(html.span.class(item.swatch).attr("aria-hidden", "true"), item.label),
        ),
      ),
    );
