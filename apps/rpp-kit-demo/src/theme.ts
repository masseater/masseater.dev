import { defineTheme, oklch } from "@masseater.dev/plover/theme";

/** @hime5 rpp-kit-demo.theme.ink */
const INK = {
  paper: oklch(0.985, 0.002, 247.839),
  card: oklch(1, 0, 0),
  text: oklch(0.21, 0.034, 264.665),
  subtle: oklch(0.446, 0.03, 256.802),
  indigo: oklch(0.488, 0.243, 264.376),
  white: oklch(0.985, 0, 0),
  chrome: oklch(0.955, 0.006, 264.5),
  divider: oklch(0.928, 0.006, 264.531),
  input: oklch(0.6, 0.02, 264.5),
  red: oklch(0.577, 0.245, 27.325),
  amber: oklch(0.666, 0.179, 58.318),
  green: oklch(0.52, 0.15, 150),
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
    warning: { surface: INK.amber, foreground: INK.text, text: oklch(0.5, 0.15, 58) },
    success: { surface: INK.green, foreground: INK.white },
    border: INK.divider,
    input: INK.input,
    ring: INK.indigo,
  },
  series: {
    "track-1": { light: oklch(0.586, 0.253, 17.585) },
    "track-2": { light: oklch(0.62, 0.19, 47.604) },
    "track-3": { light: oklch(0.6, 0.13, 86.047) },
    "track-4": { light: oklch(0.6, 0.18, 149.579) },
    "track-5": { light: oklch(0.6, 0.12, 215.221) },
    "track-6": { light: oklch(0.623, 0.214, 259.815) },
    "track-7": { light: oklch(0.606, 0.25, 292.717) },
    "track-8": { light: oklch(0.656, 0.241, 354.308) },
  },
  radius: "lg",
});
