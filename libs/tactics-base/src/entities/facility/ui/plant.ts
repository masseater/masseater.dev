import { Array as Arr, pipe } from "effect";
import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from "three";
import type { Object3D } from "three";

import facilities from "#/entities/facility/model/facilities.json";
import { createRig } from "#/entities/unit/@x/facility.ts";
import { partOf } from "#/shared/lib/mesh.ts";
import type { MeshData } from "#/shared/lib/mesh.ts";
import type { Paints } from "#/shared/lib/paints.ts";

export type FacilityKind = keyof typeof facilities;

type Part = Readonly<{
  name: string;
  at: readonly number[];
  toon: MeshData;
  glow: MeshData;
  parts: readonly Part[];
}>;

export type Plant = Readonly<{
  kind: FacilityKind;
  group: Group;
  parts: ReadonlyMap<string, Object3D>;
  height: number;
  width: number;
}>;

const HALF = 2;
const WHOLE = 1;
const SPARE = { x: 0.45, y: 0.08, depth: -0.35, turn: -0.3 } as const;
const hitPaint = new MeshBasicMaterial();

const skins = (part: Part, paints: Paints): readonly Object3D[] => {
  const glow = partOf(part.glow, paints.glow);
  glow.castShadow = false;
  glow.receiveShadow = false;
  return [partOf(part.toon, paints.toon), glow];
};

const assemble =
  (paints: Paints) =>
  (part: Part): Group => {
    const group = new Group();
    group.name = part.name;
    group.position.fromArray(part.at);
    const children = pipe(part.parts, Arr.map(assemble(paints)));
    group.add(...skins(part, paints), ...children);
    return group;
  };

const named = (group: Group): ReadonlyMap<string, Object3D> => {
  const parts = new Map<string, Object3D>();
  group.traverse((part) => {
    parts.set(part.name, part);
  });
  return parts;
};

export const hitBoxOf = (kind: FacilityKind, name: string): Mesh => {
  const { size, shiftX, shiftZ } = facilities[kind].hit;
  const [width = HALF, height = HALF, depth = HALF] = size;
  const shape = new BoxGeometry(width, height, depth).translate(shiftX, height / HALF, shiftZ);
  const hit = new Mesh(shape, hitPaint);
  hit.visible = false;
  hit.name = name;
  return hit;
};

const spareOf = (paints: Paints): Object3D => {
  const spare = createRig("template", paints).root;
  spare.position.set(SPARE.x, SPARE.y, SPARE.depth);
  spare.rotation.y = SPARE.turn;
  spare.scale.setScalar(WHOLE / facilities.hangar.scale);
  return spare;
};

export const createPlant = (kind: FacilityKind, paints: Paints): Plant => {
  const spec = facilities[kind];
  const group = assemble(paints)(spec.body);
  const parts = named(group);
  const [across = HALF] = spec.hit.size;
  group.scale.setScalar(spec.scale);
  if (kind === "hangar") {
    group.add(spareOf(paints));
  }
  return { kind, group, parts, height: spec.height, width: across * spec.scale };
};

export const specOf = (kind: FacilityKind): Omit<(typeof facilities)[FacilityKind], "body"> =>
  facilities[kind];
