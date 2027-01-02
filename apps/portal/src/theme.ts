import { defineTheme } from "@r_masseater/plover/theme";

/** @hime5 portal.theme.gray */
const GRAY = {
  paper: { lightness: 0.982, chroma: 0.004, hue: 286 },
  white: { lightness: 1, chroma: 0, hue: 0 },
  ink: { lightness: 0.22, chroma: 0.004, hue: 286 },
  soft: { lightness: 0.962, chroma: 0.005, hue: 286 },
  subtle: { lightness: 0.49, chroma: 0.004, hue: 286 },
  line: { lightness: 0.86, chroma: 0.003, hue: 286 },
  input: { lightness: 0.52, chroma: 0.003, hue: 286 },
  total: { lightness: 0.36, chroma: 0.003, hue: 286 },
  totalSoft: { lightness: 0.95, chroma: 0.002, hue: 286 },
  mark: { lightness: 0.64, chroma: 0.003, hue: 286 },
} as const;

/** @hime5 portal.theme.key */
const KEY = {
  strong: { lightness: 0.32, chroma: 0.19, hue: 266 },
  soft: { lightness: 0.955, chroma: 0.025, hue: 266 },
  focus: { lightness: 0.58, chroma: 0.19, hue: 252 },
} as const;

/** @hime5 portal.theme.signal */
const SIGNAL = {
  green: { lightness: 0.52, chroma: 0.14, hue: 150 },
  greenStrong: { lightness: 0.42, chroma: 0.12, hue: 150 },
  greenSoft: { lightness: 0.96, chroma: 0.03, hue: 150 },
  greenMid: { lightness: 0.63, chroma: 0.1, hue: 150 },
  greenDeep: { lightness: 0.5, chroma: 0.12, hue: 150 },
  red: { lightness: 0.55, chroma: 0.2, hue: 27 },
  redStrong: { lightness: 0.44, chroma: 0.17, hue: 27 },
  redSoft: { lightness: 0.96, chroma: 0.025, hue: 27 },
  redMid: { lightness: 0.66, chroma: 0.1, hue: 27 },
  redDeep: { lightness: 0.53, chroma: 0.15, hue: 27 },
  orange: { lightness: 0.55, chroma: 0.15, hue: 55 },
  sky: { lightness: 0.64, chroma: 0.09, hue: 235 },
} as const;

/** @hime5 portal.theme.color-scheme */
const COLOR_SCHEME = "light";

/**
 * @hime5 portal.theme.theme
 * @stability experimental
 */
export const theme = defineTheme({
  colorScheme: COLOR_SCHEME,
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
