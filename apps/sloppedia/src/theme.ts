import { defineTheme } from "@r_masseater/plover/theme";

/** @hime5 sloppedia.theme.wiki */
const WIKI = {
  paper: { lightness: 1, chroma: 0, hue: 0 },
  text: { lightness: 0.233, chroma: 0.003, hue: 247.9 },
  subtle: { lightness: 0.446, chroma: 0.009, hue: 248.3 },
  link: { lightness: 0.533, chroma: 0.152, hue: 262.2 },
  linkNew: { lightness: 0.579, chroma: 0.201, hue: 26.2 },
  border: { lightness: 0.62, chroma: 0.013, hue: 250.6 },
  divider: { lightness: 0.836, chroma: 0.008, hue: 252.3 },
  surface: { lightness: 0.982, chroma: 0.002, hue: 247.8 },
  chrome: { lightness: 0.944, chroma: 0.006, hue: 255.5 },
  warning: { lightness: 0.85, chroma: 0.13, hue: 85 },
  success: { lightness: 0.45, chroma: 0.13, hue: 150 },
} as const;

/** @hime5 sloppedia.theme.color-scheme */
const COLOR_SCHEME = "light";

/**
 * @hime5 sloppedia.theme.theme
 * @stability experimental
 */
export const theme = defineTheme({
  colorScheme: COLOR_SCHEME,
  light: {
    background: WIKI.paper,
    foreground: WIKI.text,
    card: { surface: WIKI.paper, foreground: WIKI.text },
    popover: { surface: WIKI.paper, foreground: WIKI.text, border: WIKI.border },
    primary: { surface: WIKI.link, foreground: WIKI.paper, text: WIKI.link },
    secondary: { surface: WIKI.chrome, foreground: WIKI.text },
    muted: { surface: WIKI.surface, foreground: WIKI.subtle },
    accent: { surface: WIKI.chrome, foreground: WIKI.text },
    destructive: { surface: WIKI.linkNew, foreground: WIKI.paper, text: WIKI.linkNew },
    warning: { surface: WIKI.warning, foreground: WIKI.text },
    success: { surface: WIKI.success, foreground: WIKI.paper },
    border: WIKI.divider,
    input: WIKI.border,
    ring: WIKI.link,
  },
  radius: "none",
  fonts: { display: "shippori-mincho-b1" },
});
