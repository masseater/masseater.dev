import { Array as Arr, pipe } from "effect";
import { Group, MathUtils, Vector3 } from "three";
import type { Object3D } from "three";

import { solidOf } from "#/mesh.ts";
import type { Paints } from "#/paints.ts";
import props from "#/scenery/props.json";
import { heightOf, SEA } from "#/terrain/index.ts";

/** @hime5 tactics-base.harbour.harbour */
export type Harbour = Readonly<{ group: Group; sail: (time: number) => void }>;

/** @hime5 tactics-base.harbour.pose */
type Pose = Readonly<{ at: Vector3; heading: number }>;

/** @hime5 tactics-base.harbour.course */
type Course =
  | Readonly<{
      course: "orbit";
      center: Readonly<{ x: number; depth: number }>;
      radius: Readonly<{ x: number; depth: number }>;
      phase: number;
      speed: number;
    }>
  | Readonly<{ course: "cruise"; depth: number; speed: number; offset: number }>
  | Readonly<{ course: "moored"; x: number; depth: number; heading: number }>;

/** @hime5 tactics-base.harbour.ship */
type Ship = Readonly<{ hull: "boat" | "cargo"; scale: number; course: Course }>;

/** @hime5 tactics-base.harbour.draft */
const DRAFT = 0.1;

/** @hime5 tactics-base.harbour.half */
const HALF = 2;

/** @hime5 tactics-base.harbour.abeam */
const ABEAM = Math.PI / HALF;

/** @hime5 tactics-base.harbour.line */
const LINE = { span: 260, lead: 60 } as const;

/** @hime5 tactics-base.harbour.ahead */
const AHEAD = 0;

/** @hime5 tactics-base.harbour.ships */
const SHIPS: readonly Ship[] = [
  {
    hull: "cargo",
    scale: 1,
    course: {
      course: "orbit",
      center: { x: 22, depth: -47 },
      radius: { x: 16, depth: 6 },
      phase: 0,
      speed: 0.04,
    },
  },
  {
    hull: "boat",
    scale: 1,
    course: {
      course: "orbit",
      center: { x: -7, depth: -36 },
      radius: { x: 5, depth: 4 },
      phase: 2,
      speed: 0.1,
    },
  },
  {
    hull: "boat",
    scale: 1,
    course: {
      course: "orbit",
      center: { x: 30, depth: -36 },
      radius: { x: 6, depth: 3 },
      phase: 4,
      speed: -0.08,
    },
  },
  { hull: "cargo", scale: 3, course: { course: "cruise", depth: -110, speed: 1, offset: 0 } },
  { hull: "cargo", scale: 3, course: { course: "cruise", depth: -160, speed: -0.7, offset: 90 } },
  {
    hull: "cargo",
    scale: 1,
    course: { course: "moored", x: 4.7, depth: -33, heading: ABEAM },
  },
  {
    hull: "cargo",
    scale: 1,
    course: { course: "moored", x: 16.7, depth: -34, heading: -ABEAM },
  },
];

/** @hime5 tactics-base.harbour.level */
const level = heightOf(SEA) - DRAFT;

const bearingOf = (speed: number): number => {
  if (speed > AHEAD) {
    return AHEAD;
  }
  return Math.PI;
};

const poseOf = (course: Course, time: number): Pose => {
  if (course.course === "orbit") {
    const angle = course.phase + time * course.speed;
    const way = Math.sign(course.speed);
    return {
      at: new Vector3(
        course.center.x + course.radius.x * Math.cos(angle),
        level,
        course.center.depth + course.radius.depth * Math.sin(angle),
      ),
      heading: Math.atan2(
        -course.radius.depth * Math.cos(angle) * way,
        -course.radius.x * Math.sin(angle) * way,
      ),
    };
  }
  if (course.course === "cruise") {
    const along = MathUtils.euclideanModulo(course.offset + time * course.speed, LINE.span);
    return {
      at: new Vector3(along - LINE.lead, level, course.depth),
      heading: bearingOf(course.speed),
    };
  }
  return { at: new Vector3(course.x, level, course.depth), heading: course.heading };
};

/** @hime5 tactics-base.harbour.afloat */
type Afloat = Readonly<{ ship: Ship; hull: Object3D }>;

const launch =
  (paints: Paints) =>
  (ship: Ship): Afloat => {
    const hull = solidOf(props[ship.hull], paints.toon);
    hull.scale.setScalar(ship.scale);
    return { ship, hull };
  };

export const createHarbour = (paints: Paints): Harbour => {
  const fleet = pipe(SHIPS, Arr.map(launch(paints)));
  const group = new Group();
  group.add(
    ...pipe(
      fleet,
      Arr.map(({ hull }) => hull),
    ),
  );
  const sail = (time: number): void => {
    for (const { ship, hull } of fleet) {
      const pose = poseOf(ship.course, time);
      hull.position.copy(pose.at);
      hull.rotation.y = pose.heading;
    }
  };
  sail(AHEAD);
  return { group, sail };
};
