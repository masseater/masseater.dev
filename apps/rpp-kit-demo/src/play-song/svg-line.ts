import type { Html } from "effect/ui/html";

/** @stability experimental */
export type SvgLine<Msg> = Html.SvgElement<Msg, never, SVGLineElement, "line">;

/** @stability experimental */
export const verticalLine = <Msg>({
  html,
  x,
}: Readonly<{ html: Html.H<Msg>; x: string }>): SvgLine<Msg> =>
  html.line
    .attr("stroke", "currentColor")
    .attr("x1", x)
    .attr("x2", x)
    .attr("y1", "0")
    .attr("y2", "100%");
