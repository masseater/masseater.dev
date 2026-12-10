import { Array as Arr, pipe } from "effect";
import { AmbientLight, DirectionalLight, Group, PointLight, Vector3 } from "three";

import { sunwardAt } from "#/daylight/moods.ts";
import type { Mood } from "#/daylight/moods.ts";

/** @hime5 tactics-base.lights.lamp-spec */
export type LampSpec = Readonly<{ at: Vector3; shade: string; full: number }>;

/** @hime5 tactics-base.daylight.lights.lamp */
export type Lamp = Readonly<{ light: PointLight; full: number }>;

/** @hime5 tactics-base.lights.lights */
export type Lights = Readonly<{
  group: Group;
  ambient: AmbientLight;
  sun: DirectionalLight;
  key: DirectionalLight;
  lamps: readonly Lamp[];
}>;

/** @hime5 tactics-base.lights.shadow */
const SHADOW = {
  map: 2048,
  reach: 28,
  near: 1,
  far: 160,
  bias: -0.0015,
  normalBias: 0.02,
  zoom: 2.3,
  pair: 2,
  distance: 70,
} as const;

/** @hime5 tactics-base.lights.lamp */
const LAMP = { reach: 9, decay: 2 } as const;

/** @hime5 tactics-base.lights.key */
const KEY = { shade: "#fff0dc" } as const;

/** @hime5 tactics-base.lights.white */
const WHITE = "#ffffff";

/** @hime5 tactics-base.lights.off */
const OFF = 0;

/** @hime5 tactics-base.lights.full */
const FULL = 1;

/** @hime5 tactics-base.lights.up */
const UP = new Vector3(OFF, FULL, OFF);

const sunOf = (): DirectionalLight => {
  const sun = new DirectionalLight(WHITE, FULL);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW.map, SHADOW.map);
  sun.shadow.camera.near = SHADOW.near;
  sun.shadow.camera.far = SHADOW.far;
  sun.shadow.bias = SHADOW.bias;
  sun.shadow.normalBias = SHADOW.normalBias;
  return sun;
};

const lampOf = ({ at, shade, full }: LampSpec): Lamp => {
  const light = new PointLight(shade, OFF, LAMP.reach, LAMP.decay);
  light.position.copy(at);
  return { light, full };
};

export const createLights = (specs: readonly LampSpec[]): Lights => {
  const ambient = new AmbientLight(WHITE, FULL);
  const sun = sunOf();
  const key = new DirectionalLight(KEY.shade, OFF);
  const lamps = pipe(specs, Arr.map(lampOf));
  const group = new Group();
  group.add(ambient, sun, sun.target, key, key.target);
  group.add(
    ...pipe(
      lamps,
      Arr.map(({ light }) => light),
    ),
  );
  return { group, ambient, sun, key, lamps };
};

export const setMood = ({ ambient, sun, lamps }: Lights, mood: Mood): void => {
  ambient.color.set(mood.ambient.shade);
  ambient.intensity = mood.ambient.level * Math.PI;
  sun.color.set(mood.sun.shade);
  sun.intensity = mood.sun.level * Math.PI;
  for (const { light, full } of lamps) {
    light.intensity = full * mood.lamps;
  }
};

const spanTo = (sun: DirectionalLight, reach: number): void => {
  const { camera } = sun.shadow;
  if (camera.right !== reach) {
    camera.left = -reach;
    camera.right = reach;
    camera.top = reach;
    camera.bottom = -reach;
    camera.updateProjectionMatrix();
  }
};

const snapped = (value: number, texel: number): number => Math.round(value / texel) * texel;

export const aimSun = (
  { sun }: Lights,
  mood: Mood,
  view: Readonly<{ focus: Vector3; zoom: number }>,
): void => {
  const sunward = sunwardAt(mood.sun.height);
  const right = new Vector3().crossVectors(UP, sunward).normalize();
  const up = new Vector3().crossVectors(sunward, right);
  const reach = Math.max(SHADOW.reach, view.zoom * SHADOW.zoom);
  const texel = (reach * SHADOW.pair) / SHADOW.map;
  const flat = new Vector3(view.focus.x, OFF, view.focus.z);
  spanTo(sun, reach);
  sun.target.position
    .copy(right)
    .multiplyScalar(snapped(flat.dot(right), texel))
    .addScaledVector(up, snapped(flat.dot(up), texel));
  sun.position.copy(sun.target.position).addScaledVector(sunward, SHADOW.distance);
  sun.target.updateMatrixWorld();
};
