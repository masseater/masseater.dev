import { Predicate } from "effect";

import type { RegisteredSeries, RegisteredTone } from "#/model/index.ts";

import { flagged, numberText, shownWhen, styled } from "./attributed.ts";
import type { Align, Attributed, Justify, Size, Space } from "./attributed.ts";

/**
 * @hime5 plover.design-system.page-width
 * @stability experimental
 */
export type PageWidth = "sm" | "md" | "lg" | "xl" | "full";

/** @stability experimental */
export const Page = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ width?: PageWidth; gap?: Space; padding?: Space }> = {},
): Out =>
  styled(element, "page", {
    "data-width": options.width ?? "lg",
    "data-gap": options.gap,
    "data-padding": options.padding,
  });

/** @stability experimental */
export const Stack = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ gap?: Space; align?: Align; padding?: Space }> = {},
): Out =>
  styled(element, "stack", {
    "data-gap": options.gap,
    "data-align": options.align,
    "data-padding": options.padding,
  });

/** @stability experimental */
export const Cluster = <Out>(
  element: Attributed<Out>,
  options: Readonly<{
    gap?: Space;
    align?: Align;
    justify?: Justify;
    nowrap?: boolean;
    padding?: Space;
  }> = {},
): Out =>
  styled(element, "cluster", {
    "data-padding": options.padding,
    "data-gap": options.gap,
    "data-align": options.align,
    "data-justify": options.justify,
    "data-nowrap": flagged(options.nowrap),
  });

/** @hime5 plover.design-system.columns */
const COLUMNS = { two: 2, three: 3, four: 4, six: 6 } as const;

/**
 * @hime5 plover.design-system.grid-columns
 * @stability experimental
 */
export type GridColumns = (typeof COLUMNS)[keyof typeof COLUMNS];

/** @hime5 plover.design-system.lines */
const LINES = { one: 1, two: 2, three: 3 } as const;

/**
 * @hime5 plover.design-system.skeleton-lines
 * @stability experimental
 */
export type SkeletonLines = (typeof LINES)[keyof typeof LINES];

/** @stability experimental */
export const Grid = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ gap?: Space; min?: Size; columns?: GridColumns }> = {},
): Out =>
  styled(element, "grid", {
    "data-gap": options.gap,
    "data-min": shownWhen(Predicate.isUndefined(options.columns), options.min ?? "md"),
    "data-columns": numberText(options.columns),
  });

/** @stability experimental */
export const Split = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ gap?: Space; side?: "start" | "end"; width?: Size }> = {},
): Out =>
  styled(element, "split", {
    "data-gap": options.gap,
    "data-side": options.side ?? "start",
    "data-width": options.width ?? "md",
  });

/** @stability experimental */
export const Surface = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ tone?: RegisteredTone; padding?: Space; gap?: Space }> = {},
): Out =>
  styled(element, "surface", {
    "data-tone": options.tone ?? "card",
    "data-padding": options.padding,
    "data-gap": options.gap,
  });

/** @stability experimental */
export const Section = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ gap?: Space }> = {},
): Out => styled(element, "section", { "data-gap": options.gap });

/** @stability experimental */
export const Text = <Out>(
  element: Attributed<Out>,
  options: Readonly<{
    size?: Size | undefined;
    tone?: RegisteredTone | undefined;
    quiet?: boolean | undefined;
    bold?: boolean | undefined;
    mono?: boolean | undefined;
    numeric?: boolean | undefined;
    align?: "start" | "center" | "end" | undefined;
    truncate?: boolean | undefined;
    preserve?: boolean | undefined;
    struck?: boolean | undefined;
  }> = {},
): Out =>
  element.attrs({
    "data-text": "",
    "data-text-size": options.size,
    "data-tone": options.tone,
    "data-text-quiet": flagged(options.quiet),
    "data-text-bold": flagged(options.bold),
    "data-text-mono": flagged(options.mono),
    "data-text-numeric": flagged(options.numeric),
    "data-text-align": options.align,
    "data-text-truncate": flagged(options.truncate),
    "data-text-preserve": flagged(options.preserve),
    "data-text-struck": flagged(options.struck),
  });

/** @stability experimental */
export const Badge = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ tone?: RegisteredTone }> = {},
): Out => styled(element, "badge", { "data-tone": options.tone ?? "secondary" });

/** @stability experimental */
export const Code = <Out>(element: Attributed<Out>): Out => styled(element, "code");

/** @stability experimental */
export const Series = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ series: RegisteredSeries; shape?: "swatch" | "bar" | "fill" | "stroke" }>,
): Out =>
  styled(element, "series", {
    "data-series": options.series,
    "data-shape": options.shape ?? "fill",
  });

/** @stability experimental */
export const Skeleton = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ lines?: SkeletonLines }> = {},
): Out =>
  styled(element, "skeleton", {
    "data-lines": String(options.lines ?? LINES.one),
    "aria-busy": "true",
  });

/** @stability experimental */
export const VisuallyHidden = <Out>(element: Attributed<Out>): Out =>
  element.attrs({ "data-visually-hidden": "" });
