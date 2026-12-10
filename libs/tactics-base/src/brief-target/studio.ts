import { Option } from "effect";
import { AmbientLight, DirectionalLight, Group, OrthographicCamera, Scene, Vector3 } from "three";
import type { Mesh, Object3D, Texture } from "three";

import type { Screen } from "#/screen/index.ts";
import { sightOf } from "#/sight.ts";

/** @hime5 tactics-base.studio.angle */
export type Angle = Readonly<{ yaw: number; pitch: number; at: Vector3; half: number }>;

/** @hime5 tactics-base.studio.take */
export type Take = Readonly<{
  sitter: Object3D;
  padded: boolean;
  angle: Angle;
  size: Readonly<{ width: number; height: number }>;
  accent: string;
  threshold: number;
}>;

/** @hime5 tactics-base.studio.studio */
export type Studio = Readonly<{ shoot: (take: Take) => Texture }>;

/** @hime5 tactics-base.studio.lamp */
type Lamp = Readonly<{ back: number; side: number; lift: number }>;

/** @hime5 tactics-base.studio.light */
const LIGHT = {
  ambient: { shade: "#b8c4d8", level: 0.62 },
  key: { shade: "#fff4e0", level: 0.55, back: 6, side: -4, lift: 5 },
  rim: { shade: "#ffffff", level: 0.85, back: -6, side: 4, lift: 2 },
} as const;

/** @hime5 tactics-base.studio.lens */
const LENS = { near: 0.1, far: 80, distance: 30 } as const;

/** @hime5 tactics-base.studio.look */
const LOOK = { highlight: 1.25, reference: 1_000_000 } as const;

/** @hime5 tactics-base.studio.column */
const COLUMN = { right: 0, up: 1 } as const;

/** @hime5 tactics-base.studio.square */
const SQUARE = 1;

const aim = (camera: OrthographicCamera, { angle, size }: Take): void => {
  const across = (angle.half * size.width) / size.height;
  camera.left = -across;
  camera.right = across;
  camera.top = angle.half;
  camera.bottom = -angle.half;
  camera.position.copy(angle.at).addScaledVector(sightOf(angle), LENS.distance);
  camera.lookAt(angle.at);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
};

const spotOf = (camera: OrthographicCamera, angle: Angle, lamp: Lamp): Vector3 => {
  const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, COLUMN.right);
  const up = new Vector3().setFromMatrixColumn(camera.matrixWorld, COLUMN.up);
  return angle.at
    .clone()
    .addScaledVector(sightOf(angle), lamp.back)
    .addScaledVector(right, lamp.side)
    .addScaledVector(up, lamp.lift);
};

const point = (light: DirectionalLight, from: Vector3, at: Vector3): void => {
  light.position.copy(from);
  light.target.position.copy(at);
  light.target.updateMatrixWorld();
};

export const createStudio = (screen: Screen, pad: Mesh): Studio => {
  const scene = new Scene();
  const seat = new Group();
  const key = new DirectionalLight(LIGHT.key.shade, LIGHT.key.level * Math.PI);
  const rim = new DirectionalLight(LIGHT.rim.shade, LIGHT.rim.level * Math.PI);
  const camera = new OrthographicCamera(-SQUARE, SQUARE, SQUARE, -SQUARE, LENS.near, LENS.far);
  const ambient = new AmbientLight(LIGHT.ambient.shade, LIGHT.ambient.level * Math.PI);
  scene.add(ambient, key, key.target, rim, rim.target, pad, seat);
  return {
    shoot: (take): ReturnType<Studio["shoot"]> => {
      seat.clear();
      seat.add(take.sitter);
      pad.visible = take.padded;
      aim(camera, take);
      point(key, spotOf(camera, take.angle, LIGHT.key), take.angle.at);
      point(rim, spotOf(camera, take.angle, LIGHT.rim), take.angle.at);
      rim.color.set(take.accent);
      return screen.cutout(
        { scene, camera, ...take.size, tag: "bust" },
        {
          threshold: take.threshold,
          highlight: LOOK.highlight,
          reference: LOOK.reference,
          outdoors: Option.none(),
        },
      );
    },
  };
};
