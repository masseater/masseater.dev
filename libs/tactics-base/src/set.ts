import { Array as Arr, pipe } from "effect";
import { PerspectiveCamera } from "three";

import { moodAt, MOODS, setMood } from "#/daylight/index.ts";
import type { Mood } from "#/daylight/index.ts";
import { createPaints } from "#/paints.ts";
import type { Paints } from "#/paints.ts";
import type { Screen } from "#/screen/index.ts";

import type { Brief } from "./brief.ts";
import type { Target } from "./cast.ts";
import { colour } from "./look.ts";
import { createLookout } from "./lookout.ts";
import type { Lookout } from "./lookout.ts";
import { createWorld } from "./scene.ts";
import type { World } from "./scene.ts";

/** @hime5 tactics-base.set.set */
export type Set = Readonly<{
  host: HTMLElement;
  world: World;
  mood: Mood;
  paints: Paints;
  camera: PerspectiveCamera;
  lookout: Lookout;
}>;

export const setUp = (host: HTMLElement, brief: Brief, screen: Screen): Set => {
  const paints = createPaints();
  const world = createWorld(brief, paints);
  const mood = MOODS[moodAt(brief.clock.hour)];
  setMood(world.lights, mood);
  paints.window.color.set(mood.windows);
  colour(screen, mood);
  return { host, world, mood, paints, camera: new PerspectiveCamera(), lookout: createLookout() };
};

export const targetsOf = ({ world }: Set): readonly Target[] => [
  ...pipe(
    world.members,
    Arr.map(({ target }) => target),
  ),
  ...pipe(
    world.posts,
    Arr.map(({ target }) => target),
  ),
];
