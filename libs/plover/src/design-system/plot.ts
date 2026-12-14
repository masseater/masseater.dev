import { Option, pipe } from "effect";

import type { RegisteredTone } from "#/model/index.ts";

import { flagged, styled } from "./attributed.ts";
import type { Attributed } from "./attributed.ts";

/**
 * @hime5 plover.design-system.plot-inset
 * @stability experimental
 */
export type PlotInset = Readonly<{ top: number; right: number; bottom: number; left: number }>;

/**
 * @hime5 plover.design-system.plot-corner
 * @stability experimental
 */
export type PlotCorner = Readonly<{ x: "start" | "end"; y: "top" | "bottom" }>;

const px = (value: number): string => `${String(value)}px`;

const heightStyle = (height: number | undefined): string | undefined =>
  pipe(
    Option.fromUndefinedOr(height),
    Option.map((value) => `--plot-height: ${px(value)}`),
    Option.getOrUndefined,
  );

/** @stability experimental */
export const Plot = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ height?: number | undefined }> = {},
): Out =>
  styled(element, "plot", {
    "data-fixed": flagged(Option.isSome(Option.fromUndefinedOr(options.height))),
    style: heightStyle(options.height),
  });

/** @stability experimental */
export const PlotArea = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ inset: PlotInset; overlay?: boolean }>,
): Out =>
  styled(element, "plot-area", {
    "data-overlay": flagged(options.overlay),
    style: `--plot-top: ${px(options.inset.top)}; --plot-right: ${px(options.inset.right)}; --plot-bottom: ${px(options.inset.bottom)}; --plot-left: ${px(options.inset.left)}`,
  });

/** @stability experimental */
export const PlotNote = <Out>(element: Attributed<Out>, corner: PlotCorner): Out =>
  styled(element, "plot-note", { "data-x": corner.x, "data-y": corner.y });

/** @stability experimental */
export const Mark = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ tone: RegisteredTone; shape?: "fill" | "stroke" }>,
): Out =>
  styled(element, "mark", { "data-tone": options.tone, "data-shape": options.shape ?? "fill" });
