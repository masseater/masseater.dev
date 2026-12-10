import { Array as Arr, Option, pipe } from "effect";
import { Raycaster } from "three";
import type { Camera, Object3D, Vector2 } from "three";

/** @hime5 tactics-base.pick.picking */
export type Picking = Readonly<{ camera: Camera; marks: readonly Object3D[] }>;

/** @hime5 tactics-base.pick.ray */
const ray = new Raycaster();

const isShown = (object: Object3D): boolean =>
  pipe(
    Option.fromNullishOr(object.parent),
    Option.match({
      onNone: () => true,
      onSome: (parent) => parent.visible && isShown(parent),
    }),
  );

export const pickAt = ({ camera, marks }: Picking, point: Vector2): Option.Option<string> => {
  ray.setFromCamera(point, camera);
  return pipe(
    ray.intersectObjects([...marks], false),
    Arr.findFirst((hit) => isShown(hit.object)),
    Option.map((hit) => hit.object.name),
  );
};
