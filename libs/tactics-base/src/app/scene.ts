import { Array as Arr, pipe } from "effect";
import { Scene } from "three";
import type { Object3D } from "three";

import { createLights } from "#/entities/daylight/index.ts";
import type { Lights } from "#/entities/daylight/index.ts";
import type { Alert } from "#/entities/facility/index.ts";
import {
  createGreenery,
  createHarbour,
  createTown,
  createTraffic,
  createYard,
} from "#/entities/scenery/index.ts";
import { createGround, planOf, surveyTerrain } from "#/entities/terrain/index.ts";
import type { Ground, Terrain } from "#/entities/terrain/index.ts";
import type { Paints } from "#/shared/lib/paints.ts";

import type { Brief } from "./brief.ts";
import { garrison, layoutOf, muster } from "./cast.ts";
import type { Member, Post, Stage } from "./cast.ts";
import { lampsOf } from "./lamps.ts";

export type Pulse = Readonly<{ time: number; tick: number }>;

export type World = Readonly<{
  scene: Scene;
  terrain: Terrain;
  ground: Ground;
  lights: Lights;
  members: readonly Member[];
  posts: readonly Post[];
  props: readonly Object3D[];
  step: (pulse: Pulse, alertOf: (id: string) => Alert) => void;
}>;

const BLINK = { period: 20, lit: 10 } as const;
const FLAG = { rate: 2.5, pair: 2, raised: 0 } as const;

const waveFlag = (members: readonly Member[], time: number, still: boolean): void => {
  const raised = still || Math.floor(time * FLAG.rate) % FLAG.pair === FLAG.raised;
  for (const { rig } of members) {
    rig.flagRaised.visible = raised;
    rig.flagFolded.visible = !raised;
  }
};

type Dressing = Pick<World, "ground" | "props"> & Readonly<{ step: (pulse: Pulse) => void }>;

const dress = (scene: Scene, stage: Stage): Dressing => {
  const ground = createGround(stage.terrain, stage.paints.gradient);
  const town = createTown(stage.terrain.sites, stage.paints);
  const traffic = createTraffic(stage.paints);
  const harbour = createHarbour(stage.paints);
  const yard = createYard(stage.terrain, stage.paints);
  scene.add(ground.group, town.group, traffic.group, harbour.group, yard.group);
  scene.add(createGreenery(stage.terrain, stage.paints));
  return {
    ground,
    props: yard.props,
    step: ({ time, tick }) => {
      traffic.drive(time);
      harbour.sail(time);
      for (const [index, beacon] of town.beacons.entries()) {
        beacon.visible = (tick + index * BLINK.lit) % BLINK.period < BLINK.lit;
      }
    },
  };
};

type Cast = Pick<World, "lights" | "members" | "posts">;

const people = (scene: Scene, brief: Brief, stage: Stage): Cast => {
  const members = muster(brief, layoutOf(brief), stage);
  const posts = garrison(brief, stage);
  const lights = createLights(lampsOf(posts));
  scene.add(lights.group);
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
  return { lights, members, posts };
};

export const createWorld = (brief: Brief, paints: Paints): World => {
  const terrain = surveyTerrain(planOf(layoutOf(brief)));
  const stage = { terrain, paints };
  const scene = new Scene();
  const set = dress(scene, stage);
  const cast = people(scene, brief, stage);
  return {
    ...set,
    ...cast,
    scene,
    terrain,
    step: (pulse, alertOf) => {
      set.step(pulse);
      waveFlag(cast.members, pulse.time, brief.motion === "reduced");
      for (const post of cast.posts) {
        post.idle({ ...pulse, alert: alertOf(post.target.id) });
      }
    },
  };
};
