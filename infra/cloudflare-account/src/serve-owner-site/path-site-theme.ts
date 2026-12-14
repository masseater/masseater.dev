import { defineTheme, oklch, palettesFromSeed } from "@masseater.dev/plover/theme";
import type { HeadingWeight, OklchColor, Theme, TonePair } from "@masseater.dev/plover/theme";

/** @hime5 cloudflare-account.path-site-theme.hue */
const HUE = 286;

/** @hime5 cloudflare-account.path-site-theme.backdrop */
const BACKDROP = {
  base: oklch(1, 0, 0),
  sky: oklch(0.932, 0.032, 255.6),
  pink: oklch(0.899, 0.061, 343.2),
  amber: oklch(0.962, 0.059, 95.6),
  indigo: oklch(0.87, 0.065, 274),
  mint: oklch(0.95, 0.052, 163.1),
} as const;

/** @hime5 cloudflare-account.path-site-theme.spec */
const SPEC = {
  colorScheme: "light",
  light: palettesFromSeed({ primaryHue: HUE, neutralHue: HUE }).light,
  fonts: { display: "roboto-flex" },
  backdrop: [
    BACKDROP.base,
    BACKDROP.sky,
    BACKDROP.pink,
    BACKDROP.amber,
    BACKDROP.indigo,
    BACKDROP.mint,
  ],
} as const;

/**
 * @hime5 cloudflare-account.path-site-theme.path-site-theme
 * @stability experimental
 */
export const pathSiteTheme = defineTheme(SPEC);

/** @stability experimental */
export const pathSiteThemeWith = <
  const Tones extends string = never,
  const Series extends string = never,
>(
  extra: Readonly<{
    tones?: Readonly<Record<Tones, Readonly<{ light: TonePair }>>>;
    series?: Readonly<Record<Series, Readonly<{ light: OklchColor }>>>;
    headingWeight?: HeadingWeight;
  }>,
): Theme<Tones, Series> => defineTheme({ ...SPEC, ...extra });
