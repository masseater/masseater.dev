import { flagged, styled } from "./attributed.ts";
import type { Attributed, Size, Space } from "./attributed.ts";

/**
 * @hime5 plover.design-system.breakpoint
 * @stability experimental
 */
export type Breakpoint = "sm" | "md" | "lg";

/**
 * @hime5 plover.design-system.list-marker
 * @stability experimental
 */
export type ListMarker = "disc" | "decimal" | "none";

/** @stability experimental */
export const Prose = <Out>(element: Attributed<Out>): Out => styled(element, "prose");

/** @stability experimental */
export const List = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ marker?: ListMarker; gap?: Space; inline?: boolean; divided?: boolean }> = {},
): Out =>
  styled(element, "list", {
    "data-marker": options.marker ?? "none",
    "data-gap": options.gap,
    "data-inline": flagged(options.inline),
    "data-divided": flagged(options.divided),
  });

/** @stability experimental */
export const Sticky = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ offset?: Space }> = {},
): Out => element.attrs({ "data-sticky": options.offset ?? "md" });

/** @stability experimental */
export const Visible = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ from?: Breakpoint; until?: Breakpoint }>,
): Out => element.attrs({ "data-visible-from": options.from, "data-visible-until": options.until });

/** @stability experimental */
export const Float = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ width?: Size }> = {},
): Out => element.attrs({ "data-float": options.width ?? "md" });

/** @stability experimental */
export const Scroller = <Out>(
  element: Attributed<Out>,
  options: Readonly<{ height?: Size; maxHeight?: Size }>,
): Out =>
  element.attrs({
    "data-scroller": "",
    "data-height": options.height,
    "data-max-height": options.maxHeight,
  });
