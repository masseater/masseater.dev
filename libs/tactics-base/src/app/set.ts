import { Array as Arr, pipe } from "effect";
import { PerspectiveCamera } from "three";

import { moodAt, MOODS, setMood } from "#/entities/daylight/index.ts";
import type { Mood } from "#/entities/daylight/index.ts";
import type { Screen } from "#/entities/screen/index.ts";
import { createPaints } from "#/shared/lib/paints.ts";
import type { Paints } from "#/shared/lib/paints.ts";

import type { Brief } from "./brief.ts";
import type { Target } from "./cast.ts";
import { colour } from "./look.ts";
import { createLookout } from "./lookout.ts";
import type { Lookout } from "./lookout.ts";
import { createWorld } from "./scene.ts";
import type { World } from "./scene.ts";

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
