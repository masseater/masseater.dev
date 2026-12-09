import { Scene } from "three";
import type { Object3D } from "three";

import type { Lights } from "#/daylight/index.ts";
import type { Dust } from "#/dust/index.ts";
import type { Alert } from "#/facility/index.ts";
import type { Paints } from "#/paints.ts";
import {
  createGreenery,
  createHarbour,
  createTown,
  createTraffic,
  createYard,
} from "#/scenery/index.ts";
import { createGround, planOf, surveyTerrain } from "#/terrain/index.ts";
import type { Ground, Terrain } from "#/terrain/index.ts";

import type { Brief } from "./brief.ts";
import { layoutOf } from "./cast.ts";
import type { Member, Post, Stage } from "./cast.ts";
import { people } from "./people.ts";

/** @hime5 tactics-base.scene.pulse */
export type Pulse = Readonly<{ time: number; tick: number }>;

/** @hime5 tactics-base.scene.world */
export type World = Readonly<{
  scene: Scene;
  terrain: Terrain;
  ground: Ground;
  lights: Lights;
  dust: Dust;
  members: readonly Member[];
  posts: readonly Post[];
  props: readonly Object3D[];
  step: (pulse: Pulse, alertOf: (id: string) => Alert) => void;
}>;

/** @hime5 tactics-base.scene.blink */
const BLINK = { period: 20, lit: 10 } as const;

/** @hime5 tactics-base.scene.flag */
const FLAG = { rate: 2.5, pair: 2, raised: 0 } as const;

const waveFlag = (members: readonly Member[], time: number, still: boolean): void => {
  const raised = still || Math.floor(time * FLAG.rate) % FLAG.pair === FLAG.raised;
  for (const { rig } of members) {
    rig.flagRaised.visible = raised;
    rig.flagFolded.visible = !raised;
  }
};

/** @hime5 tactics-base.scene.dressing */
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
    step: ({ time, tick }): void => {
      traffic.drive(time);
      harbour.sail(time);
      for (const [index, beacon] of town.beacons.entries()) {
        beacon.visible = (tick + index * BLINK.lit) % BLINK.period < BLINK.lit;
      }
    },
  };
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
    step: (pulse, alertOf): void => {
      set.step(pulse);
      waveFlag(cast.members, pulse.time, brief.motion === "reduced");
      for (const post of cast.posts) {
        post.idle({ ...pulse, alert: alertOf(post.target.id) });
      }
    },
  };
};
