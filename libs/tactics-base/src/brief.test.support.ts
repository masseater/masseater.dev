import { Effect, Function as Fn } from "effect";

import type { Brief } from "./brief.ts";

/** @hime5 tactics-base.brief.test.support.watch */
export type Watch = Readonly<{ now: () => number; wind: (millis: number) => Effect.Effect<void> }>;

/** @hime5 tactics-base.brief.test.support.units */
const UNITS = 23;

/** @hime5 tactics-base.brief.test.support.site */
const SITE = "https://base.test";

/** @hime5 tactics-base.brief.test.support.frame */
const frame = Effect.callback<number>((resume) => {
  requestAnimationFrame((stamp) => {
    resume(Effect.succeed(stamp));
  });
});

export const createWatch = (): Watch => {
  let at = performance.now();
  return {
    now: () => at,
    wind: (millis) =>
      Effect.gen(function* wind() {
        at += millis;
        yield* frame;
        yield* frame;
      }),
  };
};

export const briefOf = (hour: number): Brief => ({
  lead: { name: "lead", description: "the owner of the base" },
  units: Array.from({ length: UNITS }, (_unused, index) => ({
    name: `unit ${index}`,
    kind: "site",
    description: `the project number ${index}`,
    href: `${SITE}/projects#${index}`,
  })),
  facilities: [
    { kind: "hangar", name: "Projects", description: "things made", href: `${SITE}/projects` },
    { kind: "comms", name: "Slog", description: "writing", href: `${SITE}/slog` },
    { kind: "radar", name: "Sloppedia", description: "an encyclopedia", href: `${SITE}/sloppedia` },
    { kind: "paint", name: "Nikogori", description: "pictures", href: `${SITE}/nikogori` },
    { kind: "stage", name: "AI Produced", description: "songs", href: `${SITE}/ai-produced` },
    { kind: "site", name: "Blogs", description: "essays", href: `${SITE}/blogs` },
  ],
  clock: { hour, now: () => hour },
  motion: "reduced",
  report: Fn.constVoid,
});

export const liveBriefOf = (hour: number, watch: Watch): Brief => ({
  ...briefOf(hour),
  clock: { hour, now: watch.now },
  motion: "full",
});
