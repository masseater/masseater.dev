import { Array as Arr, pipe } from "effect";

import type { RegisteredTone } from "#/model/index.ts";

import { flagged, styled, trait } from "./attributed.ts";
import type { Attributed } from "./attributed.ts";

/**
 * @hime5 plover.design-system.row-track
 * @stability experimental
 */
export type RowTrack = "fit" | "fill";

/**
 * @hime5 plover.design-system.indent-level
 * @stability experimental
 */
export type IndentLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** @hime5 plover.design-system.row-tracks */
const TRACKS: Readonly<Record<RowTrack, string>> = {
  fit: "max-content",
  fill: "minmax(0, 1fr)",
};

/** @stability experimental */
export const Highlight = <Out>(
  element: Attributed<Out>,
  options: Readonly<{
    tone?: RegisteredTone | undefined;
    strong?: boolean | undefined;
    dashed?: boolean | undefined;
  }>,
): Out =>
  trait(element, {
    "data-highlight": "",
    "data-tone": options.tone,
    "data-highlight-strong": flagged(options.strong),
    "data-highlight-dashed": flagged(options.dashed),
  });

/**
 * @hime5 plover.design-system.pulse-step
 * @stability experimental
 */
export type PulseStep = 0 | 1 | 2 | 3 | 4;

/** @stability experimental */
export const Pulse = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ step?: PulseStep | undefined }> = {},
): Out => trait(element, { "data-pulse": String(options.step ?? 0) });

/** @stability experimental */
export const Indent = <Out>(element: Attributed<Out>, level: IndentLevel): Out =>
  trait(element, { "data-indent": String(level) });

/** @stability experimental */
export const Rows = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ columns: readonly RowTrack[] }>,
): Out =>
  styled(element, "rows", {
    style: `--rows: ${pipe(
      options.columns,
      Arr.map((track) => TRACKS[track]),
      Arr.join(" "),
    )}`,
  });

/** @stability experimental */
export const TextOverlay = <Out>(element: Attributed<Out>): Out => styled(element, "text-overlay");
