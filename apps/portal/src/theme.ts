import { defineTheme, oklch } from "@masseater.dev/plover/theme";

/** @hime5 portal.theme.gray */
const GRAY = {
  paper: oklch(0.982, 0.004, 286),
  white: oklch(1, 0, 0),
  ink: oklch(0.22, 0.004, 286),
  soft: oklch(0.962, 0.005, 286),
  subtle: oklch(0.49, 0.004, 286),
  line: oklch(0.86, 0.003, 286),
  input: oklch(0.52, 0.003, 286),
  total: oklch(0.36, 0.003, 286),
  totalSoft: oklch(0.95, 0.002, 286),
  mark: oklch(0.64, 0.003, 286),
} as const;

/** @hime5 portal.theme.key */
const KEY = {
  strong: oklch(0.32, 0.19, 266),
  soft: oklch(0.955, 0.025, 266),
  focus: oklch(0.58, 0.19, 252),
} as const;

/** @hime5 portal.theme.signal */
const SIGNAL = {
  green: oklch(0.52, 0.14, 150),
  greenStrong: oklch(0.42, 0.12, 150),
  greenSoft: oklch(0.96, 0.03, 150),
  greenMid: oklch(0.63, 0.1, 150),
  greenDeep: oklch(0.5, 0.12, 150),
  red: oklch(0.55, 0.2, 27),
  redStrong: oklch(0.44, 0.17, 27),
  redSoft: oklch(0.96, 0.025, 27),
  redMid: oklch(0.66, 0.1, 27),
  redDeep: oklch(0.53, 0.15, 27),
  orange: oklch(0.55, 0.15, 55),
  sky: oklch(0.64, 0.09, 235),
} as const;

/**
 * @hime5 portal.theme.theme
 * @stability experimental
 */
export const theme = defineTheme({
  colorScheme: "light",
  light: {
    background: GRAY.paper,
    foreground: GRAY.ink,
    card: { surface: GRAY.white, foreground: GRAY.ink },
    popover: { surface: GRAY.white, foreground: GRAY.ink, border: GRAY.input },
    primary: { surface: KEY.strong, foreground: GRAY.white, text: KEY.strong },
    secondary: { surface: GRAY.soft, foreground: GRAY.ink },
    muted: { surface: GRAY.soft, foreground: GRAY.subtle },
    accent: { surface: KEY.soft, foreground: KEY.strong },
    destructive: { surface: SIGNAL.red, foreground: GRAY.white, text: SIGNAL.red },
    warning: { surface: SIGNAL.orange, foreground: GRAY.white, text: SIGNAL.orange },
    success: { surface: SIGNAL.green, foreground: GRAY.white, text: SIGNAL.green },
    border: GRAY.line,
    input: GRAY.input,
    ring: KEY.focus,
  },
  tones: {
    income: {
      light: {
        surface: SIGNAL.greenSoft,
        foreground: SIGNAL.greenStrong,
        text: SIGNAL.greenStrong,
      },
    },
    expense: {
      light: { surface: SIGNAL.redSoft, foreground: SIGNAL.redStrong, text: SIGNAL.redStrong },
    },
    total: { light: { surface: GRAY.totalSoft, foreground: GRAY.ink, text: GRAY.ink } },
  },
  series: {
    income: { light: SIGNAL.green },
    expense: { light: SIGNAL.red },
    total: { light: GRAY.total },
    "income-soft": { light: SIGNAL.greenMid },
    "expense-soft": { light: SIGNAL.redMid },
    "total-soft": { light: GRAY.mark },
    "asset-current": { light: SIGNAL.greenMid },
    "asset-fixed": { light: SIGNAL.greenDeep },
    "liability-current": { light: SIGNAL.redMid },
    "liability-fixed": { light: SIGNAL.redDeep },
    "net-assets": { light: SIGNAL.sky },
    balance: { light: GRAY.total },
    "expense-line": { light: SIGNAL.redStrong },
    savings: { light: GRAY.input },
    "income-text": { light: SIGNAL.greenStrong },
    "expense-text": { light: SIGNAL.redStrong },
    "total-text": { light: GRAY.ink },
    "savings-text": { light: GRAY.total },
  },
  radius: "md",
  fonts: { body: "noto-sans-jp", display: "noto-sans-jp" },
});
