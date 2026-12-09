import { MathUtils, OrthographicCamera, Vector3 } from "three";
import type { Camera, PerspectiveCamera } from "three";

/** @hime5 tactics-base.lens.lens */
export type Lens = Readonly<{
  position: Vector3;
  right: Vector3;
  up: Vector3;
  forward: Vector3;
  near: number;
  far: number;
  flat: boolean;
  halfWidth: number;
  halfHeight: number;
}>;

/** @hime5 tactics-base.lens.scene-camera */
export type SceneCamera = OrthographicCamera | PerspectiveCamera;

/** @hime5 tactics-base.lens.column */
const COLUMN = { right: 0, up: 1, back: 2 } as const;

/** @hime5 tactics-base.lens.half */
const HALF = 0.5;

const spanOf = (camera: SceneCamera): Readonly<{ halfWidth: number; halfHeight: number }> => {
  if (camera instanceof OrthographicCamera) {
    return {
      halfWidth: (camera.right - camera.left) * HALF,
      halfHeight: (camera.top - camera.bottom) * HALF,
    };
  }
  const halfHeight = Math.tan(MathUtils.degToRad(camera.fov) * HALF);
  return { halfWidth: halfHeight * camera.aspect, halfHeight };
};

const axis = (camera: Camera, column: number): Vector3 =>
  new Vector3().setFromMatrixColumn(camera.matrixWorld, column);

export const lensOf = (camera: SceneCamera): Lens => ({
  position: new Vector3().setFromMatrixPosition(camera.matrixWorld),
  right: axis(camera, COLUMN.right),
  up: axis(camera, COLUMN.up),
  forward: axis(camera, COLUMN.back).negate(),
  near: camera.near,
  far: camera.far,
  flat: camera instanceof OrthographicCamera,
  ...spanOf(camera),
});
