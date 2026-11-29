import { Array as Arr, pipe } from "effect";
import { Vector3 } from "three";

import type { LampSpec } from "#/entities/daylight/index.ts";
import { GROUND, heightOf } from "#/entities/terrain/index.ts";

import type { Post } from "./cast.ts";

const PLAZA_LAMP = { x: 0.8, above: 2.2, depth: 0.8, shade: "#ffd9a0", full: 12 } as const;
const LAMPS = {
  hangar: { x: 0, y: 1.2, depth: 1.9, shade: "#ffb866", full: 16 },
  stage: { x: 0, y: 1.6, depth: 1.4, shade: "#b98cff", full: 13 },
  paint: { x: 0, y: 1.6, depth: 1.5, shade: "#fff0d0", full: 9 },
  site: { x: 0.4, y: 2.2, depth: 0.8, shade: "#ffb347", full: 8 },
  comms: { x: 0, y: 0, depth: 0, shade: "#000000", full: 0 },
  radar: { x: 0, y: 0, depth: 0, shade: "#000000", full: 0 },
} as const;

const lampOf = ({ plant }: Post): LampSpec => {
  const { x, y, depth, shade, full } = LAMPS[plant.kind];
  return { at: plant.group.localToWorld(new Vector3(x, y, depth)), shade, full };
};

export const lampsOf = (posts: readonly Post[]): readonly LampSpec[] => [
  ...pipe(posts, Arr.map(lampOf)),
  {
    at: new Vector3(PLAZA_LAMP.x, heightOf(GROUND) + PLAZA_LAMP.above, PLAZA_LAMP.depth),
    shade: PLAZA_LAMP.shade,
    full: PLAZA_LAMP.full,
  },
];
