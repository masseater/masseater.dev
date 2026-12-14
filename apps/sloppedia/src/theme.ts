import { defineTheme, oklch } from "@masseater.dev/plover/theme";

/** @hime5 sloppedia.theme.wiki */
const WIKI = {
  paper: oklch(1, 0, 0),
  text: oklch(0.233, 0.003, 247.9),
  subtle: oklch(0.446, 0.009, 248.3),
  link: oklch(0.533, 0.152, 262.2),
  linkNew: oklch(0.579, 0.201, 26.2),
  border: oklch(0.62, 0.013, 250.6),
  divider: oklch(0.836, 0.008, 252.3),
  surface: oklch(0.982, 0.002, 247.8),
  chrome: oklch(0.944, 0.006, 255.5),
  warning: oklch(0.85, 0.13, 85),
  success: oklch(0.45, 0.13, 150),
} as const;

/**
 * @hime5 sloppedia.theme.theme
 * @stability experimental
 */
export const theme = defineTheme({
  colorScheme: "light",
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
