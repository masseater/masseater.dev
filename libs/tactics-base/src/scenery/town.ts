import { Array as Arr, Option, pipe, Record as Rec } from "effect";
import { Color, Euler, Group, Matrix4, Quaternion, Vector3 } from "three";
import type { Object3D } from "three";

import { crowdOf } from "#/crowd.ts";
import type { Member } from "#/crowd.ts";
import { hash } from "#/hash.ts";
import { DETAIL_LAYER } from "#/layers.ts";
import { boxesOf, geometryOf, isEmpty, solidOf } from "#/mesh.ts";
import type { Paints } from "#/paints.ts";
import buildings from "#/scenery/buildings.json";
import type { District, Site } from "#/terrain/index.ts";

type BuildingKind = keyof typeof buildings;

/** @hime5 tactics-base.town.curve */
type Curve = Readonly<{ base: number; gain: number; power: number }>;

/** @hime5 tactics-base.town.shape */
type Shape = Readonly<{ near: Curve; far: Curve; low: boolean; widen: number; turned: boolean }>;

/** @hime5 tactics-base.town.raised */
type Raised = Readonly<{ site: Site; kind: BuildingKind; far: boolean }>;

/** @hime5 tactics-base.town.town */
export type Town = Readonly<{ group: Group; beacons: readonly Object3D[] }>;

/** @hime5 tactics-base.town.districts */
const DISTRICTS: Readonly<Record<Exclude<District, "open">, readonly BuildingKind[]>> = {
  lowrise: ["office", "utility", "warehouse", "office", "shop", "tanks", "solar", "office"],
  midrise: ["midriseSlab", "midriseStep"],
  tower: ["towerSpire", "towerSlab"],
  farTower: ["farTower"],
  yard: ["stack", "stack", "warehouse"],
  gantry: ["gantry"],
  outskirts: ["farBlock", "farBlock", "farShed"],
};

/** @hime5 tactics-base.town.level */
const LEVEL: Curve = { base: 1, gain: 0, power: 1 };

/** @hime5 tactics-base.town.low */
const LOW: Shape = { near: LEVEL, far: LEVEL, low: true, widen: 0, turned: true };

/** @hime5 tactics-base.town.tall */
const TALL: Shape = {
  near: { base: 0.75, gain: 0.7, power: 1 },
  far: { base: 0.5, gain: 0.4, power: 1 },
  low: false,
  widen: 0,
  turned: true,
};

/** @hime5 tactics-base.town.block */
const BLOCK: Curve = { base: 0.6, gain: 1.6, power: 2 };

/** @hime5 tactics-base.town.shed */
const SHED: Curve = { base: 0.8, gain: 0.6, power: 1 };

/** @hime5 tactics-base.town.shapes */
const SHAPES: Readonly<Record<BuildingKind, Shape>> = {
  warehouse: LOW,
  tanks: LOW,
  utility: LOW,
  solar: LOW,
  office: LOW,
  shop: LOW,
  stack: LOW,
  gantry: { ...LOW, turned: false },
  midriseSlab: TALL,
  midriseStep: TALL,
  towerSpire: TALL,
  towerSlab: TALL,
  farBlock: { ...TALL, near: BLOCK, far: BLOCK },
  farShed: { ...TALL, near: SHED, far: SHED },
  farTower: { ...TALL, widen: 0.5 },
};

/** @hime5 tactics-base.town.windows */
const WINDOWS = ["#ffe2a8", "#ffd27a", "#bfe9ff", "#fff3d8"] as const;

/** @hime5 tactics-base.town.lit */
const LIT = {
  salt: 97,
  seed: 77,
  near: { dark: 0.25, dim: 0.35, lit: 1 },
  far: { dark: 0.45, dim: 0.35, lit: 0.7 },
} as const;

/** @hime5 tactics-base.town.tint */
const TINT = { base: 0.85, spread: 0.3 } as const;

/** @hime5 tactics-base.town.stretch */
const STRETCH = 0.2;

/** @hime5 tactics-base.town.unit */
const UNIT = 1;

/** @hime5 tactics-base.town.still */
const STILL = 0;

/** @hime5 tactics-base.town.turn */
const TURN = { steps: 6, half: 2 } as const;

/** @hime5 tactics-base.town.beacon */
const BEACON = {
  kind: "towerSpire",
  floor: 0.4,
  mast: 12.4,
  half: 0.1,
  tall: 0.22,
  shade: "#ff6a55",
  pair: 2,
} as const;

const raise = (site: Site): Raised => {
  const kinds = DISTRICTS[site.district];
  const pick = Math.floor(site.roll * kinds.length) % kinds.length;
  return {
    site,
    kind: Option.getOrElse(Arr.get(kinds, pick), (): BuildingKind => "office"),
    far: site.spread > UNIT,
  };
};

const curveOf = ({ kind, far }: Raised): Curve => {
  if (far) {
    return SHAPES[kind].far;
  }
  return SHAPES[kind].near;
};

const riseOf = (raised: Raised): number => {
  const { base, gain, power } = curveOf(raised);
  const { spin, spread } = raised.site;
  return (base + gain * spin ** power) * (UNIT + (spread - UNIT) * STRETCH);
};

const turnOf = ({ kind, site }: Raised): number => {
  if (SHAPES[kind].turned) {
    return (Math.floor(site.spin * TURN.steps) * Math.PI * TURN.half) / TURN.steps;
  }
  return STILL;
};

const matrixOf = (raised: Raised): Matrix4 => {
  const { site, kind } = raised;
  const width = site.spread * (UNIT + site.spin * SHAPES[kind].widen);
  const turn = new Quaternion().setFromEuler(new Euler(STILL, turnOf(raised), STILL));
  return new Matrix4().compose(site.at, turn, new Vector3(width, riseOf(raised), width));
};

const toneOf = (far: boolean): (typeof LIT)["far" | "near"] => {
  if (far) {
    return LIT.far;
  }
  return LIT.near;
};

const dimOf = (index: number, far: boolean): number => {
  const tone = toneOf(far);
  if (hash(index, LIT.seed) < tone.dark) {
    return tone.dim;
  }
  return tone.lit;
};

const windowOf = (index: number, { site, far }: Raised): Color => {
  const shade = Arr.get(WINDOWS, Math.floor(site.spin * LIT.salt) % WINDOWS.length);
  const color = new Color(Option.getOrElse(shade, () => "#ffffff"));
  return color.multiplyScalar(dimOf(index, far));
};

const placed = (object: Object3D, far: boolean): Object3D => {
  if (far) {
    object.layers.set(DETAIL_LAYER);
  }
  return object;
};

const wallOf = (lot: Raised): Member => ({
  matrix: matrixOf(lot),
  tint: new Color().setScalar(TINT.base + lot.site.roll * TINT.spread),
});

const lightOf = (lot: Raised, index: number): Member => ({
  matrix: matrixOf(lot),
  tint: windowOf(index, lot),
});

const blockOf =
  (paints: Paints) =>
  (lots: readonly Raised[], { kind, far }: Raised): readonly Object3D[] => {
    const { body, glow } = buildings[kind];
    const walls = pipe(lots, Arr.map(wallOf));
    const shell = crowdOf({ geometry: geometryOf(body), material: paints.toon, members: walls });
    shell.castShadow = SHAPES[kind].low;
    shell.receiveShadow = true;
    if (isEmpty(glow)) {
      return [placed(shell, far)];
    }
    const lights = pipe(lots, Arr.map(lightOf));
    const lit = crowdOf({ geometry: geometryOf(glow), material: paints.window, members: lights });
    return [placed(shell, far), placed(lit, far)];
  };

const beaconOf = (raised: Raised): MeshBox => {
  const { at } = raised.site;
  const top = at.y + BEACON.mast * riseOf(raised);
  return {
    min: [at.x - BEACON.half, top, at.z - BEACON.half],
    max: [at.x + BEACON.half, top + BEACON.tall, at.z + BEACON.half],
    color: BEACON.shade,
  };
};

/** @hime5 tactics-base.town.mesh-box */
type MeshBox = Readonly<{ min: readonly number[]; max: readonly number[]; color: string }>;

const beaconsOf = (lots: readonly Raised[], paints: Paints): readonly Object3D[] => {
  const spires = pipe(
    lots,
    Arr.filter((lot) => lot.kind === BEACON.kind && !lot.far),
    Arr.map((lot, index) => ({ lot, index })),
    Arr.filter(({ lot }) => lot.site.spin > BEACON.floor),
  );
  return pipe(
    [STILL, UNIT],
    Arr.map((phase) =>
      pipe(
        spires,
        Arr.filter(({ index }) => index % BEACON.pair === phase),
        Arr.map(({ lot }) => beaconOf(lot)),
      ),
    ),
    Arr.filter(Arr.isReadonlyArrayNonEmpty),
    Arr.map((boxes) => solidOf(boxesOf(boxes), paints.glow)),
  );
};

const keyOf = ({ kind, far }: Raised): string => `${kind}:${far}`;

export const createTown = (sites: readonly Site[], paints: Paints): Town => {
  const lots = pipe(sites, Arr.map(raise));
  const block = blockOf(paints);
  const blocks = pipe(
    Rec.values(Arr.groupBy(lots, keyOf)),
    Arr.flatMap((group) => block(group, group[STILL])),
  );
  const beacons = beaconsOf(lots, paints);
  const group = new Group();
  group.add(...blocks, ...beacons);
  return { group, beacons };
};
