import { pathSiteThemeWith } from "@masseater.dev/cloudflare-account/path-site-pages";
import { oklch } from "@masseater.dev/plover/theme";

/** @hime5 nimado.theme.white */
const WHITE = oklch(0.985, 0, 0);

/** @hime5 nimado.theme.youtube */
const YOUTUBE = oklch(0.505, 0.213, 27.518);

/** @hime5 nimado.theme.nico */
const NICO = oklch(0.5, 0.134, 242.749);

/**
 * @hime5 nimado.theme.theme
 * @stability experimental
 */
export const theme = pathSiteThemeWith({
  tones: {
    youtube: { light: { surface: YOUTUBE, foreground: WHITE, text: YOUTUBE } },
    nico: { light: { surface: NICO, foreground: WHITE, text: NICO } },
  },
});
