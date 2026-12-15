import { defineTheme } from "@masseater.dev/plover/theme";

/** @hime5 rpp-kit-demo.theme.ink */
const INK = {
  paper: { lightness: 0.985, chroma: 0.002, hue: 247.839 },
  card: { lightness: 1, chroma: 0, hue: 0 },
  text: { lightness: 0.21, chroma: 0.034, hue: 264.665 },
  subtle: { lightness: 0.446, chroma: 0.03, hue: 256.802 },
  indigo: { lightness: 0.488, chroma: 0.243, hue: 264.376 },
  white: { lightness: 0.985, chroma: 0, hue: 0 },
  chrome: { lightness: 0.955, chroma: 0.006, hue: 264.5 },
  divider: { lightness: 0.928, chroma: 0.006, hue: 264.531 },
  input: { lightness: 0.6, chroma: 0.02, hue: 264.5 },
  red: { lightness: 0.577, chroma: 0.245, hue: 27.325 },
  amber: { lightness: 0.666, chroma: 0.179, hue: 58.318 },
  green: { lightness: 0.52, chroma: 0.15, hue: 150 },
} as const;

/**
 * @hime5 rpp-kit-demo.theme.theme
 * @stability experimental
 */
export const theme = defineTheme({
  colorScheme: "light",
  light: {
    background: INK.paper,
    foreground: INK.text,
    card: { surface: INK.card, foreground: INK.text },
    popover: { surface: INK.card, foreground: INK.text },
    primary: { surface: INK.indigo, foreground: INK.white, text: INK.indigo },
    secondary: { surface: INK.chrome, foreground: INK.text },
    muted: { surface: INK.chrome, foreground: INK.subtle },
    accent: { surface: INK.chrome, foreground: INK.text },
    destructive: { surface: INK.red, foreground: INK.white, text: INK.red },
    warning: {
      surface: INK.amber,
      foreground: INK.text,
      text: { lightness: 0.5, chroma: 0.15, hue: 58 },
    },
    success: { surface: INK.green, foreground: INK.white },
    border: INK.divider,
    input: INK.input,
    ring: INK.indigo,
  },
  series: {
    "track-1": { light: { lightness: 0.586, chroma: 0.253, hue: 17.585 } },
    "track-2": { light: { lightness: 0.62, chroma: 0.19, hue: 47.604 } },
    "track-3": { light: { lightness: 0.6, chroma: 0.13, hue: 86.047 } },
    "track-4": { light: { lightness: 0.6, chroma: 0.18, hue: 149.579 } },
    "track-5": { light: { lightness: 0.6, chroma: 0.12, hue: 215.221 } },
    "track-6": { light: { lightness: 0.623, chroma: 0.214, hue: 259.815 } },
    "track-7": { light: { lightness: 0.606, chroma: 0.25, hue: 292.717 } },
    "track-8": { light: { lightness: 0.656, chroma: 0.241, hue: 354.308 } },
  },
  radius: "lg",
});
