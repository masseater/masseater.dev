import { Option, pipe } from "effect";
import type { Vector3 } from "three";

import { sunwardAt } from "#/daylight/index.ts";
import type { Mood } from "#/daylight/index.ts";
import { hazeOf } from "#/leave-base/index.ts";
import type { Shot } from "#/leave-base/index.ts";
import type { Glow, Look, Screen } from "#/screen/index.ts";
import { distanceOf, fogOf } from "#/view/index.ts";
import type { Framing } from "#/view/index.ts";

/** @hime5 tactics-base.look.weather */
export type Weather = Readonly<{ framing: Framing; mood: Mood; glow: Glow }>;

/** @hime5 tactics-base.look.look */
const LOOK = { threshold: 0.25, highlight: 1.1, accent: "#e0b84a" } as const;

/** @hime5 tactics-base.look.close */
const CLOSE = { threshold: 0.07, highlight: 1.22 } as const;

const sunOf = (mood: Mood): Option.Option<Readonly<{ direction: Vector3; color: string }>> =>
  pipe(
    mood.disc,
    Option.map(({ height, shade }) => ({ direction: sunwardAt(height), color: shade })),
  );

const wideLook = ({ framing, mood, glow }: Weather): Look => ({
  threshold: LOOK.threshold,
  highlight: LOOK.highlight,
  reference: distanceOf(framing),
  outdoors: Option.some({ fog: fogOf(framing), clouds: true, sun: sunOf(mood), glow }),
});

const closeLook = ({ mood, glow }: Weather, shot: Shot): Look => ({
  threshold: CLOSE.threshold,
  highlight: CLOSE.highlight,
  reference: shot.cut.position.distanceTo(shot.subject.at),
  outdoors: Option.some({ fog: hazeOf(shot), clouds: false, sun: sunOf(mood), glow }),
});

export const lookFor = (weather: Weather, shot: Option.Option<Shot>): Look =>
  Option.match(shot, {
    onNone: () => wideLook(weather),
    onSome: (close) => closeLook(weather, close),
  });

export const colour = (screen: Screen, mood: Mood): void => {
  for (const [index, band] of screen.post.sky.value.entries()) {
    band.set(mood.sky[index] ?? LOOK.accent);
  }
  screen.post.cloudTint.value.set(mood.cloud.red, mood.cloud.green, mood.cloud.blue);
  screen.post.stars.value = mood.stars;
};
