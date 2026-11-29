import type { Html } from "@effect/ui/html";

import { verticalLine } from "./svg-line.ts";
import type { SvgLine } from "./svg-line.ts";

/** @stability experimental */
export const TimeCursor = <Msg>({
  html,
  position,
}: Readonly<{ html: Html.H<Msg>; position: number }>): SvgLine<Msg> =>
  verticalLine({ html, x: String(position) }).attr("vector-effect", "non-scaling-stroke");
