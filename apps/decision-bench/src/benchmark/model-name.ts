import type { LocalizedText } from "@masseater.dev/plover";
import { Cluster, Series } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import type { ModelSeries } from "./model-color.ts";

/** @stability experimental */
export const ModelName = <Msg>({
  html,
  tint,
  label,
}: Readonly<{ html: Html.H<Msg>; tint: ModelSeries; label: LocalizedText }>): HtmlElement<
  Msg,
  "span"
> =>
  Cluster(html.span, { gap: "xs", nowrap: true }).children(
    Series(html.span, { series: tint, shape: "swatch" }).attr("aria-hidden", "true"),
    label,
  );
