import { themeColors } from "@masseater.dev/plover/ui";
import type { ResolvedScheme } from "@masseater.dev/plover/ui";

import type { Tint } from "#/song/index.ts";

/** @hime5 daw-view.theme */
export interface Theme {
  readonly ink: string;
  readonly dim: string;
  readonly line: string;
  readonly card: string;
  readonly hot: string;
  readonly wave: string;
  readonly played: string;
  readonly wall: string;
  readonly lane: string;
  readonly grid: string;
  readonly keyWhite: string;
  readonly keyBlack: string;
  readonly font: string;
  readonly tint: Tint;
}

/** @hime5 daw-view.theme.track-tint */
const TRACK_TINT: Readonly<
  Record<ResolvedScheme, Readonly<{ lightness: number; chroma: number }>>
> = {
  light: { lightness: 0.57, chroma: 0.15 },
  dark: { lightness: 0.76, chroma: 0.13 },
};

export const readTheme = (node: HTMLElement): Theme => {
  const { colors, scheme, mono } = themeColors(node);
  return {
    ink: colors.fg,
    dim: colors["muted-fg"],
    line: colors.border,
    card: colors.card,
    hot: colors.primary,
    wave: colors["muted-fg"],
    played: colors.primary,
    wall: colors["secondary-fg"],
    lane: colors.muted,
    grid: colors.secondary,
    keyWhite: colors.bg,
    keyBlack: colors.fg,
    font: mono,
    tint: { ...TRACK_TINT[scheme], ink: colors.fg },
  };
};
