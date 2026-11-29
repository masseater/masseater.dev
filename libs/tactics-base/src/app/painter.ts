import { PerspectiveCamera } from "three";

import { aimSun, moodAt, MOODS, setMood } from "#/entities/daylight/index.ts";
import type { Mood } from "#/entities/daylight/index.ts";
import type { Glow, Screen } from "#/entities/screen/index.ts";
import { aim } from "#/entities/view/index.ts";
import { createPaints } from "#/shared/lib/paints.ts";

import type { Brief } from "./brief.ts";
import { fitTo } from "./fit.ts";
import { colour, lookOf } from "./look.ts";
import { createLookout } from "./lookout.ts";
import type { Lookout } from "./lookout.ts";
import { createWorld } from "./scene.ts";
import type { World } from "./scene.ts";

export type Set = Readonly<{
  host: HTMLElement;
  world: World;
  mood: Mood;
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
  return { host, world, mood, camera: new PerspectiveCamera(), lookout: createLookout() };
};

export const painter =
  (screen: Screen, { host, world, mood, camera, lookout }: Set, glow: (time: number) => Glow) =>
  (time: number): void => {
    const fit = fitTo(host, screen.renderer.domElement);
    const framing = lookout.frame(fit.aspect);
    aim(camera, framing, fit.aspect);
    aimSun(world.lights, mood, framing);
    screen.renderer.shadowMap.needsUpdate = true;
    screen.post.time.value = time;
    const exposure = screen.shoot({ scene: world.scene, camera, ...fit, tag: "main" });
    screen.develop(exposure, lookOf(framing, mood, glow(time)));
    screen.show(exposure, fit.zoom);
    host.dataset["scene"] = "drawn";
  };
