import { defineTheme } from "@masseater.dev/plover/theme";
import type { OklchColor, TonePair } from "@masseater.dev/plover/theme";

/**
 * @hime5 med-db.theme.accent
 * @stability experimental
 */
export const Accent = {
  pink: "pink",
  yellow: "yellow",
  cyan: "cyan",
  green: "green",
  orange: "orange",
  purple: "purple",
} as const;

/** @stability experimental */
export type AccentTone = (typeof Accent)[keyof typeof Accent];

/** @hime5 med-db.theme.night */
const NIGHT = {
  background: { lightness: 0.17, chroma: 0.03, hue: 275 },
  text: { lightness: 0.97, chroma: 0.01, hue: 275 },
  card: { lightness: 0.22, chroma: 0.04, hue: 275 },
  yellow: { lightness: 0.88, chroma: 0.18, hue: 95 },
  ink: { lightness: 0.2, chroma: 0.03, hue: 275 },
  secondary: { lightness: 0.3, chroma: 0.06, hue: 275 },
  muted: { lightness: 0.26, chroma: 0.04, hue: 275 },
  subtle: { lightness: 0.76, chroma: 0.03, hue: 275 },
  accent: { lightness: 0.32, chroma: 0.08, hue: 300 },
  red: { lightness: 0.7, chroma: 0.19, hue: 22 },
  border: { lightness: 0.32, chroma: 0.03, hue: 275 },
  input: { lightness: 0.55, chroma: 0.04, hue: 275 },
  screen: { lightness: 0.08, chroma: 0.01, hue: 275 },
} as const;

/** @hime5 med-db.theme.comment */
const COMMENT = {
  pink: { lightness: 0.79, chroma: 0.13, hue: 10 },
  orange: { lightness: 0.84, chroma: 0.17, hue: 80 },
  yellow: { lightness: 0.95, chroma: 0.2, hue: 108 },
  green: { lightness: 0.87, chroma: 0.26, hue: 142 },
  cyan: { lightness: 0.9, chroma: 0.15, hue: 195 },
  purple: { lightness: 0.65, chroma: 0.26, hue: 305 },
} as const;

const onComment = (color: OklchColor): Readonly<{ dark: TonePair }> => ({
  dark: { surface: color, foreground: NIGHT.ink, text: color },
});

/**
 * @hime5 med-db.theme.theme
 * @stability experimental
 */
export const theme = defineTheme({
  colorScheme: "dark",
  dark: {
    background: NIGHT.background,
    foreground: NIGHT.text,
    card: { surface: NIGHT.card, foreground: NIGHT.text },
    popover: { surface: NIGHT.card, foreground: NIGHT.text },
    primary: { surface: NIGHT.yellow, foreground: NIGHT.ink, text: NIGHT.yellow },
    secondary: { surface: NIGHT.secondary, foreground: NIGHT.text },
    muted: { surface: NIGHT.muted, foreground: NIGHT.subtle },
    accent: { surface: NIGHT.accent, foreground: NIGHT.text },
    destructive: { surface: NIGHT.red, foreground: NIGHT.ink, text: NIGHT.red },
    warning: { surface: COMMENT.orange, foreground: NIGHT.ink, text: COMMENT.orange },
    success: { surface: COMMENT.green, foreground: NIGHT.ink, text: COMMENT.green },
    border: NIGHT.border,
    input: NIGHT.input,
    ring: NIGHT.yellow,
  },
  tones: {
    screen: { dark: { surface: NIGHT.screen, foreground: NIGHT.text, text: COMMENT.cyan } },
    [Accent.pink]: onComment(COMMENT.pink),
    [Accent.yellow]: onComment(COMMENT.yellow),
    [Accent.cyan]: onComment(COMMENT.cyan),
    [Accent.green]: onComment(COMMENT.green),
    [Accent.orange]: onComment(COMMENT.orange),
    [Accent.purple]: onComment(COMMENT.purple),
  },
  radius: "lg",
  fonts: { body: "m-plus-rounded-1c", display: "dela-gothic-one" },
});
