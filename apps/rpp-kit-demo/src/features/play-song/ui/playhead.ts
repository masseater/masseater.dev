import type { Html } from "@effect/ui/html";

import { percentOf } from "#/entities/song/index.ts";

import { verticalLine } from "./svg-line.ts";
import type { SvgLine } from "./svg-line.ts";

/** @stability experimental */
export const Playhead = <Msg>({
  html,
  position,
}: Readonly<{ html: Html.H<Msg>; position: number }>): SvgLine<Msg> =>
  verticalLine({ html, x: percentOf(position) });
