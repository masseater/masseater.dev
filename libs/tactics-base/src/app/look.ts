import { Option, pipe } from "effect";

import { sunwardAt } from "#/entities/daylight/index.ts";
import type { Mood } from "#/entities/daylight/index.ts";
import type { Look, Screen } from "#/entities/screen/index.ts";
import { distanceOf, fogOf } from "#/entities/view/index.ts";
import type { Framing } from "#/entities/view/index.ts";

const LOOK = { threshold: 0.25, highlight: 1.1, accent: "#e0b84a", reach: 1, none: 0 } as const;

export const lookOf = (framing: Framing, mood: Mood): Look => ({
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
    glow: {
      dim: LOOK.none,
      center: framing.focus,
      reach: LOOK.reach,
      age: LOOK.none,
      accent: LOOK.accent,
      rings: false,
      hover: Option.none(),
    },
  }),
});

export const colour = (screen: Screen, mood: Mood): void => {
  for (const [index, band] of screen.post.sky.value.entries()) {
    band.set(mood.sky[index] ?? LOOK.accent);
  }
  screen.post.cloudTint.value.set(mood.cloud.red, mood.cloud.green, mood.cloud.blue);
  screen.post.stars.value = mood.stars;
};
