import { Array as Arr, Option, pipe } from "effect";
import { Vector3 } from "three";

import type { LampSpec } from "#/daylight/index.ts";
import type { FacilityKind } from "#/facility/index.ts";
import { GROUND, heightOf } from "#/terrain/index.ts";

import type { Post } from "./cast.ts";

/** @hime5 tactics-base.lamps.fixture */
type Fixture = Readonly<{ x: number; y: number; depth: number; shade: string; full: number }>;

/** @hime5 tactics-base.lamps.plaza-lamp */
const PLAZA_LAMP = { x: 0.8, above: 2.2, depth: 0.8, shade: "#ffd9a0", full: 12 } as const;

/** @hime5 tactics-base.lamps.lamps */
const LAMPS: Readonly<Partial<Record<FacilityKind, Fixture>>> = {
  hangar: { x: 0, y: 1.2, depth: 1.9, shade: "#ffb866", full: 16 },
  stage: { x: 0, y: 1.6, depth: 1.4, shade: "#b98cff", full: 13 },
  paint: { x: 0, y: 1.6, depth: 1.5, shade: "#fff0d0", full: 9 },
  site: { x: 0.4, y: 2.2, depth: 0.8, shade: "#ffb347", full: 8 },
};

const lampOf = ({ plant }: Post): Option.Option<LampSpec> =>
  pipe(
    Option.fromNullishOr(LAMPS[plant.kind]),
    Option.map(({ x, y, depth, shade, full }) => ({
      at: plant.group.localToWorld(new Vector3(x, y, depth)),
      shade,
      full,
    })),
  );

export const lampsOf = (posts: readonly Post[]): readonly LampSpec[] => [
  ...pipe(posts, Arr.map(lampOf), Arr.getSomes),
  {
    at: new Vector3(PLAZA_LAMP.x, heightOf(GROUND) + PLAZA_LAMP.above, PLAZA_LAMP.depth),
    shade: PLAZA_LAMP.shade,
    full: PLAZA_LAMP.full,
  },
];
