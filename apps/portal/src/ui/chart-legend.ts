import type { verbatim } from "@r_masseater/plover";
import { Cluster, Series, Text } from "@r_masseater/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

type RegisteredSeries = Parameters<typeof Series>[1]["series"];

/**
 * @hime5 portal.ui.chart-legend.legend-item
 * @stability experimental
 */
export type LegendItem = Readonly<{
  key: string;
  label: LocalizedText;
  series: RegisteredSeries;
  shape: "swatch" | "bar";
}>;

/** @stability experimental */
export const ChartLegend = <Msg>({
  html,
  items,
}: Readonly<{ html: Html.H<Msg>; items: readonly LegendItem[] }>): ReturnType<
  Html.H<Msg>["ul"]["attr"]
> =>
  Text(Cluster(html.ul, { gap: "md" }), { size: "xs", quiet: true })
    .attrs({ "aria-label": messages.text("legend"), role: "list" })
    .children(
      pipe(
        items,
        Arr.map((item) =>
          Cluster(html.li.key(item.key), { gap: "xs", nowrap: true }).children(
            Series(html.span, { series: item.series, shape: item.shape }).attr(
              "aria-hidden",
              "true",
            ),
            item.label,
          ),
        ),
      ),
    );
