import { formatNumber } from "@masseater.dev/plover";
import { Cluster, Grid, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { displayText } from "#/benchmark/display-label.ts";
import { tintOf } from "#/benchmark/model-color.ts";
import { ModelName } from "#/benchmark/model-name.ts";
import type { TaskEntry } from "#/benchmark/ranking.ts";

/** @stability experimental */
export const ModelKey = <Msg>({
  html,
  entries,
}: Readonly<{ html: Html.H<Msg>; entries: readonly TaskEntry[] }>): HtmlElement<Msg, "ol"> =>
  Text(Grid(html.ol, { gap: "xs", min: "xs" }), { size: "xs", quiet: true })
    .attr("role", "list")
    .children(
      pipe(
        entries,
        Arr.map((entry) =>
          Cluster(html.li, { gap: "xs", nowrap: true })
            .key(entry.model.model)
            .children(
              Text(html.span, { numeric: true, bold: true }).children(formatNumber(entry.mark)),
              ModelName({
                html,
                tint: tintOf(entry.model.model),
                label: displayText(entry),
              }),
            ),
        ),
      ),
    );
