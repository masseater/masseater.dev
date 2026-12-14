import { defineTheme, oklch } from "@masseater.dev/plover/theme";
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
export type Accent = (typeof Accent)[keyof typeof Accent];

/** @hime5 med-db.theme.night */
const NIGHT = {
  background: oklch(0.17, 0.03, 275),
  text: oklch(0.97, 0.01, 275),
  card: oklch(0.22, 0.04, 275),
  yellow: oklch(0.88, 0.18, 95),
  ink: oklch(0.2, 0.03, 275),
  secondary: oklch(0.3, 0.06, 275),
  muted: oklch(0.26, 0.04, 275),
  subtle: oklch(0.76, 0.03, 275),
  accent: oklch(0.32, 0.08, 300),
  red: oklch(0.7, 0.19, 22),
  border: oklch(0.32, 0.03, 275),
  input: oklch(0.55, 0.04, 275),
  screen: oklch(0.08, 0.01, 275),
} as const;

/** @hime5 med-db.theme.comment */
const COMMENT = {
  pink: oklch(0.79, 0.13, 10),
  orange: oklch(0.84, 0.17, 80),
  yellow: oklch(0.95, 0.2, 108),
  green: oklch(0.87, 0.26, 142),
  cyan: oklch(0.9, 0.15, 195),
  purple: oklch(0.65, 0.26, 305),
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
