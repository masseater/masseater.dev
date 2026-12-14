import { pathSiteThemeWith } from "@masseater.dev/cloudflare-account/path-site-pages";

/** @hime5 nimado.theme.white */
const WHITE = { lightness: 0.985, chroma: 0, hue: 0 };

/** @hime5 nimado.theme.youtube */
const YOUTUBE = { lightness: 0.505, chroma: 0.213, hue: 27.518 };

/** @hime5 nimado.theme.nico */
const NICO = { lightness: 0.5, chroma: 0.134, hue: 242.749 };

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
