import { MathUtils, Vector2, Vector3 } from "three";
import type { PerspectiveCamera } from "three";

import type { Fog } from "#/screen/index.ts";
import { sightOf } from "#/sight.ts";

/** @hime5 tactics-base.framing.framing */
export type Framing = Readonly<{
  yaw: number;
  pitch: number;
  zoom: number;
  fov: number;
  focus: Vector3;
}>;

/** @hime5 tactics-base.framing.eye */
const EYE = 1.1;

/** @hime5 tactics-base.framing.presets */
const PRESETS = {
  wide: { yaw: 28, pitch: 15, zoom: 11.4, fov: 42, x: -2, depth: -3.4 },
  tall: { yaw: 28, pitch: 19, zoom: 14, fov: 42, x: -1.6, depth: -3 },
} as const;

/** @hime5 tactics-base.framing.square */
const SQUARE = 1;

/** @hime5 tactics-base.framing.zoom */
const ZOOM = { near: 3.2, far: 30, fit: 38 } as const;

/** @hime5 tactics-base.framing.range */
const RANGE = 14.5;

/** @hime5 tactics-base.framing.lens */
const LENS = { near: 0.5, far: 950, half: 2 } as const;

/** @hime5 tactics-base.framing.fog */
const FOG = { near: 34, margin: 8, depth: 120, strength: 0.8 } as const;

export const presetFor = (aspect: number): Framing => {
  if (aspect < SQUARE) {
    const { x, depth, ...tall } = PRESETS.tall;
    return { ...tall, focus: new Vector3(x, EYE, depth) };
  }
  const { x, depth, ...wide } = PRESETS.wide;
  return { ...wide, focus: new Vector3(x, EYE, depth) };
};

export const bounded = (framing: Framing, aspect: number): Framing => {
  const focus = new Vector3(framing.focus.x, EYE, framing.focus.z);
  const flat = new Vector2(focus.x, focus.z).clampLength(SQUARE - SQUARE, RANGE);
  return {
    ...framing,
    zoom: MathUtils.clamp(framing.zoom, ZOOM.near, Math.min(ZOOM.far, ZOOM.fit / aspect)),
    focus: focus.set(flat.x, EYE, flat.y),
  };
};

export const distanceOf = ({ zoom, fov }: Framing): number =>
  zoom / Math.tan(MathUtils.degToRad(fov) / LENS.half);

export const aim = (camera: PerspectiveCamera, framing: Framing, aspect: number): void => {
  camera.fov = framing.fov;
  camera.aspect = aspect;
  camera.near = LENS.near;
  camera.far = LENS.far;
  camera.position.copy(framing.focus).addScaledVector(sightOf(framing), distanceOf(framing));
  camera.lookAt(framing.focus);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
};

export const fogOf = (framing: Framing): Fog => {
  const turn = MathUtils.degToRad(framing.yaw);
  const ground = distanceOf(framing) * Math.cos(MathUtils.degToRad(framing.pitch));
  const near = Math.max(FOG.near, ground + FOG.margin);
  return {
    near,
    far: near + FOG.depth,
    strength: FOG.strength,
    planar: false,
    origin: new Vector2(framing.focus.x, framing.focus.z),
    heading: new Vector2(-Math.sin(turn), -Math.cos(turn)),
  };
};
