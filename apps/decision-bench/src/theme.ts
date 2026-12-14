import { pathSiteThemeWith } from "@masseater.dev/cloudflare-account/path-site-pages";
import { oklch } from "@masseater.dev/plover/theme";

/**
 * @hime5 decision-bench.theme.theme
 * @stability experimental
 */
export const theme = pathSiteThemeWith({
  series: {
    "model-1": { light: oklch(0.575, 0.163, 255.5) },
    "model-2": { light: oklch(0.671, 0.175, 40.6) },
    "model-3": { light: oklch(0.629, 0.141, 162.1) },
    "model-4": { light: oklch(0.654, 0.161, 75.1) },
    "model-5": { light: oklch(0.666, 0.141, 357.4) },
    "model-6": { light: oklch(0.529, 0.18, 142.5) },
    "model-7": { light: oklch(0.527, 0.197, 283.4) },
    "model-8": { light: oklch(0.623, 0.191, 24.9) },
    "model-9": { light: oklch(0.6, 0.16, 20.1) },
    "model-10": { light: oklch(0.5, 0.16, 157.6) },
    "model-11": { light: oklch(0.6, 0.16, 295.1) },
    "model-12": { light: oklch(0.5, 0.16, 72.6) },
    "model-13": { light: oklch(0.6, 0.16, 210.1) },
    "model-14": { light: oklch(0.5, 0.16, 347.6) },
    "model-15": { light: oklch(0.6, 0.16, 125.1) },
    "model-16": { light: oklch(0.5, 0.16, 262.6) },
  },
});
