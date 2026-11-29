import { Array as Arr, Option, pipe } from "effect";
import { Raycaster } from "three";
import type { Camera, Object3D, Vector2 } from "three";

export type Picking = Readonly<{ camera: Camera; marks: readonly Object3D[] }>;

const ray = new Raycaster();

export const pickAt = ({ camera, marks }: Picking, point: Vector2): Option.Option<string> => {
  ray.setFromCamera(point, camera);
  return pipe(
    Arr.head(ray.intersectObjects([...marks], false)),
    Option.map((hit) => hit.object.name),
  );
};
