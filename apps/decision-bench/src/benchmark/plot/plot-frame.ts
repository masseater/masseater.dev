import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/** @hime5 decision-bench.plot-frame.inset */
export type Inset = Readonly<{ top: number; right: number; bottom: number; left: number }>;

const px = (value: number): string => `${value}px`;

/** @hime5 decision-bench.plot-frame.plot-size */
export type PlotSize = Readonly<{ kind: "video" } | { kind: "rows"; height: number }>;

const sizedFrame = <Msg>({
  html,
  size,
}: Readonly<{ html: Html.H<Msg>; size: PlotSize }>): HtmlElement<Msg, "div"> => {
  const frame = html.div.class("relative w-full text-xs");
  if (size.kind === "video") {
    return frame.class("aspect-video");
  }
  return frame.style({ height: px(size.height) });
};

const box = ({ top, right, bottom, left }: Inset): Readonly<Record<string, string>> => ({
  top: px(top),
  left: px(left),
  width: `calc(100% - ${px(left + right)})`,
  height: `calc(100% - ${px(top + bottom)})`,
});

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
  sizedFrame({ html, size }).children(
    html.svg
      .class("absolute overflow-visible")
      .style(box(inset))
      .attrs({ role: "img", "aria-label": label })
      .children(...marks),
    html.div
      .class("pointer-events-none absolute")
      .style(box(inset))
      .children(...overlay),
  );
