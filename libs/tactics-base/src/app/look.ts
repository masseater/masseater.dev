import { Option, pipe } from "effect";

import { sunwardAt } from "#/entities/daylight/index.ts";
import type { Mood } from "#/entities/daylight/index.ts";
import type { Glow, Look, Screen } from "#/entities/screen/index.ts";
import { distanceOf, fogOf } from "#/entities/view/index.ts";
import type { Framing } from "#/entities/view/index.ts";

const LOOK = { threshold: 0.25, highlight: 1.1, accent: "#e0b84a" } as const;

export const lookOf = (framing: Framing, mood: Mood, glow: Glow): Look => ({
  threshold: LOOK.threshold,
  highlight: LOOK.highlight,
  reference: distanceOf(framing),
  outdoors: Option.some({
    fog: fogOf(framing),
    clouds: true,
    sun: pipe(
      mood.disc,
      Option.map(({ height, shade }) => ({ direction: sunwardAt(height), color: shade })),
    ),
    glow,
  }),
});

export const colour = (screen: Screen, mood: Mood): void => {
  for (const [index, band] of screen.post.sky.value.entries()) {
    band.set(mood.sky[index] ?? LOOK.accent);
  }
  screen.post.cloudTint.value.set(mood.cloud.red, mood.cloud.green, mood.cloud.blue);
  screen.post.stars.value = mood.stars;
};
