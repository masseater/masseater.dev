import { Array as Arr, pipe } from "effect";

import { summary } from "./summary.ts";

/** @hime5 decision-bench.model-color.palette */
const PALETTE = [
  "var(--color-series-1)",
  "var(--color-series-2)",
  "var(--color-series-3)",
  "var(--color-series-4)",
  "var(--color-series-5)",
  "var(--color-series-6)",
  "var(--color-series-7)",
  "var(--color-series-8)",
] as const;

/** @hime5 decision-bench.model-color.golden-angle */
const GOLDEN_ANGLE = 137.508;

/** @hime5 decision-bench.model-color.full-turn */
const FULL_TURN = 360;

/** @hime5 decision-bench.model-color.hue-digits */
const HUE_DIGITS = 1;

/** @hime5 decision-bench.model-color.fallback */
const FALLBACK = "var(--color-muted-foreground)";

/** @hime5 decision-bench.model-color.tones */
const TONES = ["var(--series-tone-a)", "var(--series-tone-b)"] as const;

const generated = (order: number): string => {
  const hue = ((order * GOLDEN_ANGLE) % FULL_TURN).toFixed(HUE_DIGITS);
  const tone = TONES[order % TONES.length] ?? FALLBACK;
  return `oklch(${tone} var(--series-chroma) ${hue})`;
};

/** @hime5 decision-bench.model-color.colors */
const colors: ReadonlyMap<string, string> = new Map(
  pipe(
    summary.models,
    Arr.map(({ model }, order) => [model, PALETTE[order] ?? generated(order)]),
  ),
);

export const colorOf = (model: string): string => colors.get(model) ?? FALLBACK;
