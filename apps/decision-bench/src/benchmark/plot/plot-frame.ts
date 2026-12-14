import type { LocalizedText } from "@masseater.dev/plover";
import { Plot, PlotArea, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement, PlotInset } from "@masseater.dev/plover/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/** @hime5 decision-bench.plot-frame.inset */
export type Inset = PlotInset;

/** @hime5 decision-bench.plot-frame.plot-size */
export type PlotSize = Readonly<{ kind: "video" } | { kind: "rows"; height: number }>;

const heightOf = (size: PlotSize): number | undefined => {
  if (size.kind === "video") {
    return undefined;
  }
  return size.height;
};

/** @stability experimental */
export const PlotFrame = <Msg>({
  html,
  inset,
  size,
  label,
  marks,
  overlay,
}: Readonly<{
  html: Html.H<Msg>;
  inset: Inset;
  size: PlotSize;
  label: LocalizedText;
  marks: View.Children<Msg, never>;
  overlay: View.Children<Msg, never>;
}>): HtmlElement<Msg, "div"> =>
  Plot(html.div, { height: heightOf(size) }).children(
    Text(PlotArea(html.svg, { inset }), { quiet: true })
      .attrs({ role: "img", "aria-label": label })
      .children(...marks),
    PlotArea(html.div, { inset, overlay: true }).children(...overlay),
  );
