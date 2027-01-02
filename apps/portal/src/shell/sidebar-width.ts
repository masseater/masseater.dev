import { Number as Num } from "effect";

/** @hime5 portal.sidebar-width.default-sidebar-width */
export const DEFAULT_SIDEBAR_WIDTH = 256;

/** @hime5 portal.sidebar-width.min-width */
const MIN_WIDTH = 200;

/** @hime5 portal.sidebar-width.max-width */
const MAX_WIDTH = 480;

export const sidebarWidthOf = (width: number): number => {
  if (!Number.isFinite(width)) {
    return DEFAULT_SIDEBAR_WIDTH;
  }
  return Math.round(Num.clamp(width, { minimum: MIN_WIDTH, maximum: MAX_WIDTH }));
};
