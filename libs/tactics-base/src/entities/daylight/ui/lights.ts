import { Array as Arr, pipe } from "effect";
import { AmbientLight, DirectionalLight, Group, PointLight, Vector3 } from "three";

import { sunwardAt } from "#/entities/daylight/model/moods.ts";
import type { Mood } from "#/entities/daylight/model/moods.ts";

export type LampSpec = Readonly<{ at: Vector3; shade: string; full: number }>;

type Lamp = Readonly<{ light: PointLight; full: number }>;

export type Lights = Readonly<{
  group: Group;
  ambient: AmbientLight;
  sun: DirectionalLight;
  key: DirectionalLight;
  lamps: readonly Lamp[];
}>;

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
const LAMP = { reach: 9, decay: 2 } as const;
const KEY = { shade: "#fff0dc", ahead: 4, aside: -3, above: 3.5, level: 0.2 } as const;
const WHITE = "#ffffff";
const OFF = 0;
const FULL = 1;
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

export type Spotlit = Readonly<{ at: Vector3; forward: Vector3; right: Vector3 }>;

export const lightKey = ({ key, sun }: Lights, { at, forward, right }: Spotlit): void => {
  key.position.copy(at).addScaledVector(forward, KEY.ahead).addScaledVector(right, KEY.aside);
  key.position.y += KEY.above;
  key.target.position.copy(at);
  key.target.updateMatrixWorld();
  const shade = new Vector3().subVectors(sun.position, sun.target.position).setY(OFF).normalize();
  key.intensity = KEY.level * (FULL - shade.dot(forward)) * Math.PI;
};

export const dimKey = ({ key }: Lights): void => {
  key.intensity = OFF;
};
