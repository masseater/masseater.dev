import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @hime5 portal.ui.chart-legend.legend-item */
export type LegendItem = Readonly<{ label: string; swatch: string }>;

/** @hime5 portal.chart-legend.label */
const LABEL = "凡例";

/** @stability experimental */
export const ChartLegend = <Msg>({
  html,
  items,
}: Readonly<{ html: Html.H<Msg>; items: readonly LegendItem[] }>): HtmlElement<Msg, "ul"> =>
  html.ul
    .class("text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs")
    .attrs({ "aria-label": LABEL, role: "list" })
    .children(
      pipe(
        items,
        Arr.map((item) =>
          html.li
            .key(item.label)
            .class("flex items-center gap-1.5")
            .children(html.span.class(item.swatch).attr("aria-hidden", "true"), item.label),
        ),
      ),
    );
