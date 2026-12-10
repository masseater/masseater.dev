import { Array as Arr, Option, pipe } from "effect";
import type { Object3D, Vector3 } from "three";

import { createPlant, hitBoxOf as plantHit, idleOf, specOf } from "#/facility/index.ts";
import type { Beat, FacilityKind, Plant } from "#/facility/index.ts";
import { hash } from "#/hash.ts";
import { cellKey, ORIGIN, ringOf } from "#/hex.ts";
import type { Cell } from "#/hex.ts";
import type { Paints } from "#/paints.ts";
import type { Layout, Terrain } from "#/terrain/index.ts";
import {
  accentOf,
  createRig,
  hitBoxOf,
  isUnitKind,
  labelOf,
  slotsFor,
  SPARES,
  VOXEL,
} from "#/unit/index.ts";
import type { Rig, UnitKind } from "#/unit/index.ts";

import type { Brief, FacilityBrief } from "./brief.ts";
import { LEAD, rosterOf } from "./roster.ts";
import type { Posting } from "./roster.ts";

/** @hime5 tactics-base.cast.mark */
export type Mark = Readonly<{
  id: string;
  label: string;
  name: string;
  description: string;
  accent: string;
  href: Option.Option<string>;
  root: Object3D;
  at: Vector3;
  height: number;
  reach: number;
  body: Readonly<{ height: number; width: number }>;
}>;

/** @hime5 tactics-base.cast.target */
export type Target =
  | (Mark & Readonly<{ form: "facility"; kind: FacilityKind }>)
  | (Mark & Readonly<{ form: "unit"; kind: UnitKind }>);

/** @hime5 tactics-base.cast.member */
export type Member = Posting &
  Readonly<{
    target: Target;
    rig: Rig;
    face: number;
    phase: number;
  }>;

/** @hime5 tactics-base.cast.post */
export type Post = Readonly<{ target: Target; plant: Plant; idle: (beat: Beat) => void }>;

/** @hime5 tactics-base.cast.stage */
export type Stage = Readonly<{ terrain: Terrain; paints: Paints }>;

/** @hime5 tactics-base.cast.face */
const FACE = { front: 0.49, sway: 0.9, salt: 3, half: 0.5 } as const;

/** @hime5 tactics-base.cast.unit-height */
const UNIT_HEIGHT = 1.9;

/** @hime5 tactics-base.cast.own-cell */
const OWN_CELL = 1;

/** @hime5 tactics-base.cast.world-pace */
const WORLD_PACE = 1;

/** @hime5 tactics-base.cast.phase */
const PHASE = { step: 13, shift: 5, salt: 77 } as const;

/** @hime5 tactics-base.cast.body */
const BODY = { lead: 17, crew: 15, slim: 0 } as const;

const kindOf = (kind: string): UnitKind => {
  if (isUnitKind(kind)) {
    return kind;
  }
  return "site";
};

const topAt = (terrain: Terrain, cell: Cell): Option.Option<Vector3> => {
  const tile = terrain.tiles.get(cellKey(cell));
  return Option.map(Option.fromNullishOr(tile), ({ top }) => top);
};

/** @hime5 tactics-base.cast.recruit */
type Recruit = Readonly<{
  kind: UnitKind;
  name: string;
  description: string;
  href: Option.Option<string>;
}>;

const recruitsOf = ({ lead, units }: Brief): readonly Recruit[] => [
  { kind: "lead", name: lead.name, description: lead.description, href: Option.none() },
  ...pipe(
    units,
    Arr.map((unit) => ({ ...unit, kind: kindOf(unit.kind), href: Option.some(unit.href) })),
  ),
];

const faceOf = (index: number): number => {
  if (index === LEAD) {
    return FACE.front;
  }
  return FACE.front + (hash(index, FACE.salt) - FACE.half) * FACE.sway;
};

const bodyOf = (kind: UnitKind): Mark["body"] => {
  if (kind === "lead") {
    return { height: BODY.lead * VOXEL, width: BODY.slim };
  }
  return { height: BODY.crew * VOXEL, width: BODY.slim };
};

const enlist =
  (paints: Paints) =>
  (recruit: Recruit, at: Vector3, posting: Posting): Member => {
    const { index } = posting;
    const rig = createRig(recruit.kind, paints);
    const id = `unit:${index}`;
    const face = faceOf(index);
    rig.root.position.copy(at);
    rig.root.rotation.y = face;
    rig.root.add(hitBoxOf(id));
    return {
      ...posting,
      rig,
      face,
      phase: hash(index * PHASE.step + PHASE.shift, PHASE.salt),
      target: {
        ...recruit,
        id,
        form: "unit",
        label: labelOf(recruit.kind),
        accent: accentOf(recruit.kind),
        root: rig.root,
        at,
        height: UNIT_HEIGHT,
        reach: OWN_CELL,
        body: bodyOf(recruit.kind),
      },
    };
  };

export const muster = (brief: Brief, layout: Layout, world: Stage): readonly Member[] => {
  const join = enlist(world.paints);
  const postingOf = rosterOf(layout, (cell) => topAt(world.terrain, cell));
  return pipe(
    Arr.zip(recruitsOf(brief), [ORIGIN, ...layout.pads]),
    Arr.map(([recruit, cell], index) =>
      Option.map(topAt(world.terrain, cell), (at) => join(recruit, at, postingOf(index))),
    ),
    Arr.getSomes,
  );
};

const station =
  (terrain: Terrain, paints: Paints) =>
  (brief: FacilityBrief): Option.Option<Post> => {
    const spec = specOf(brief.kind);
    return Option.map(topAt(terrain, spec), (at) => {
      const plant = createPlant(brief.kind, paints);
      const id = `facility:${brief.kind}`;
      plant.group.position.copy(at);
      plant.group.rotation.y = Math.atan2(-at.x, -at.z);
      plant.group.add(plantHit(brief.kind, id));
      plant.group.updateMatrixWorld(true);
      return {
        plant,
        idle: idleOf(plant, WORLD_PACE),
        target: {
          id,
          form: "facility",
          kind: brief.kind,
          label: spec.label,
          name: brief.name,
          description: brief.description,
          accent: spec.accent,
          href: Option.some(brief.href),
          root: plant.group,
          at,
          height: plant.height,
          reach: spec.reach,
          body: plant,
        },
      };
    });
  };

export const garrison = (brief: Brief, world: Stage): readonly Post[] =>
  pipe(brief.facilities, Arr.map(station(world.terrain, world.paints)), Arr.getSomes);

const claimOf = (kind: FacilityKind): Layout["claims"][number] => {
  const { column, row, apron } = specOf(kind);
  return { cell: { column, row }, raised: kind === "radar", apron };
};

export const layoutOf = (brief: Brief): Layout => {
  const claims = pipe(
    brief.facilities,
    Arr.map(({ kind }) => claimOf(kind)),
  );
  const taken = pipe(
    claims,
    Arr.flatMap(({ cell }) => [cell, ...ringOf(cell)]),
    Arr.map(cellKey),
  );
  return { pads: slotsFor(brief.units.length, new Set(taken)), spares: SPARES, claims };
};
