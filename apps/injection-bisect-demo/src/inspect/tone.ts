import { Highlight, Mark, Pulse } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import type { Tone } from "#/inspection/index.ts";

/** @hime5 injection-bisect-demo.tone.rect */
type Rect<Msg> = Html.SvgElement<Msg, never, SVGRectElement, "rect">;

export const highlighted = <Msg>(
  span: HtmlElement<Msg, "span">,
  { tone, answer }: Readonly<{ tone: Tone; answer: boolean }>,
): HtmlElement<Msg, "span"> => {
  if (tone === "pending") {
    return Pulse(Highlight(span, { tone: "warning", dashed: answer }));
  }
  if (tone === "miss") {
    return Highlight(span, { tone: "primary", dashed: answer });
  }
  if (tone === "hit" || tone === "injection") {
    return Highlight(span, { tone: "destructive", strong: tone === "injection", dashed: answer });
  }
  if (answer) {
    return Highlight(span, { tone: "card", dashed: true });
  }
  return span;
};

export const barOf = <Msg>(rect: Rect<Msg>, tone: Tone): Rect<Msg> => {
  if (tone === "pending") {
    return Pulse(Mark(rect, { tone: "warning" }));
  }
  if (tone === "miss") {
    return Mark(rect, { tone: "primary" });
  }
  if (tone === "hit" || tone === "injection") {
    return Mark(rect, { tone: "destructive" });
  }
  return Mark(rect, { tone: "muted" });
};
