import { Array as Arr, pipe } from "effect";
import type { Scene } from "three";

import { createLights } from "#/entities/daylight/index.ts";
import type { Lights } from "#/entities/daylight/index.ts";
import { createDust } from "#/entities/dust/index.ts";
import type { Dust } from "#/entities/dust/index.ts";

import type { Brief } from "./brief.ts";
import { garrison, layoutOf, muster } from "./cast.ts";
import type { Member, Post, Stage } from "./cast.ts";
import { lampsOf } from "./lamps.ts";

export type Cast = Readonly<{
  dust: Dust;
  lights: Lights;
  members: readonly Member[];
  posts: readonly Post[];
}>;

export const people = (scene: Scene, brief: Brief, stage: Stage): Cast => {
  const members = muster(brief, layoutOf(brief), stage);
  const posts = garrison(brief, stage);
  const lights = createLights(lampsOf(posts));
  const dust = createDust();
  scene.add(lights.group, dust.group);
  scene.add(
    ...pipe(
      members,
      Arr.map(({ rig }) => rig.root),
    ),
  );
  scene.add(
    ...pipe(
      posts,
      Arr.map(({ plant }) => plant.group),
    ),
  );
  return { dust, lights, members, posts };
};
