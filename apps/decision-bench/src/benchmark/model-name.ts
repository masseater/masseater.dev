import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

/** @hime5 decision-bench.model-name.size */
const SIZE = "10";

/** @hime5 decision-bench.model-name.center */
const CENTER = "5";

/** @stability experimental */
export const ModelName = <Msg>({
  html,
  color,
  label,
}: Readonly<{ html: Html.H<Msg>; color: string; label: LocalizedText }>): HtmlElement<
  Msg,
  "span"
> =>
  html.span.class("inline-flex items-center gap-2").children(
    html.svg
      .class("shrink-0")
      .attrs({ "aria-hidden": "true", width: SIZE, height: SIZE })
      .children(html.circle.attr("r", CENTER).attrs({ cx: CENTER, cy: CENTER, fill: color })),
    label,
  );
