import { Array as Arr, Option, pipe } from "effect";
import type { Object3D, Vector3 } from "three";

import { createPlant, hitBoxOf as plantHit, idleOf, specOf } from "#/entities/facility/index.ts";
import type { Beat, FacilityKind, Plant } from "#/entities/facility/index.ts";
import type { Layout, Terrain } from "#/entities/terrain/index.ts";
import {
  accentOf,
  createRig,
  hitBoxOf,
  isUnitKind,
  labelOf,
  slotsFor,
  SPARES,
} from "#/entities/unit/index.ts";
import type { Rig, UnitKind } from "#/entities/unit/index.ts";
import { hash } from "#/shared/lib/hash.ts";
import { cellKey, ORIGIN, ringOf } from "#/shared/lib/hex.ts";
import type { Cell } from "#/shared/lib/hex.ts";
import type { Paints } from "#/shared/lib/paints.ts";

import type { Brief, FacilityBrief } from "./brief.ts";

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
}>;

export type Target =
  | (Mark & Readonly<{ form: "facility"; kind: FacilityKind }>)
  | (Mark & Readonly<{ form: "unit"; kind: UnitKind }>);

export type Member = Readonly<{ target: Target; rig: Rig; face: number }>;

export type Post = Readonly<{ target: Target; plant: Plant; idle: (beat: Beat) => void }>;

export type Stage = Readonly<{ terrain: Terrain; paints: Paints }>;

const FACE = { front: 0.49, sway: 0.9, salt: 3, half: 0.5 } as const;
const UNIT_HEIGHT = 1.9;
const LEAD = 0;
const WHOLE = 1;
const OWN_CELL = 1;
const SPARE = { x: 0.45, y: 0.08, depth: -0.35, turn: -0.3 } as const;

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

const enlist =
  (paints: Paints) =>
  (recruit: Recruit, at: Vector3, index: number): Member => {
    const rig = createRig(recruit.kind, paints);
    const id = `unit:${index}`;
    const face = faceOf(index);
    rig.root.position.copy(at);
    rig.root.rotation.y = face;
    rig.root.add(hitBoxOf(id));
    return {
      rig,
      face,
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
      },
    };
  };

export const muster = (brief: Brief, layout: Layout, world: Stage): readonly Member[] => {
  const join = enlist(world.paints);
  return pipe(
    Arr.zip(recruitsOf(brief), [ORIGIN, ...layout.pads]),
    Arr.map(([recruit, cell], index) =>
      Option.map(topAt(world.terrain, cell), (at) => join(recruit, at, index)),
    ),
    Arr.getSomes,
  );
};

const spareOf = (plant: Plant, paints: Paints): void => {
  if (plant.kind === "hangar") {
    const spare = createRig("template", paints).root;
    spare.position.set(SPARE.x, SPARE.y, SPARE.depth);
    spare.rotation.y = SPARE.turn;
    spare.scale.setScalar(WHOLE / specOf("hangar").scale);
    plant.group.add(spare);
  }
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
      spareOf(plant, paints);
      plant.group.updateMatrixWorld(true);
      return {
        plant,
        idle: idleOf(plant),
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
