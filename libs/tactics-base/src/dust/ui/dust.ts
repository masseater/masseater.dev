import { Array as Arr, Option, pipe } from "effect";
import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from "three";

import type { Spark } from "#/dust/model/index.ts";
import { DETAIL_LAYER } from "#/layers.ts";

/** @hime5 tactics-base.dust.dust */
export type Dust = Readonly<{ group: Group; show: (sparks: readonly Spark[]) => void }>;

/** @hime5 tactics-base.dust.limit */
const LIMIT = 160;

/** @hime5 tactics-base.dust.fallback */
const FALLBACK = "#d8d2c4";

const paintOf = (colour: string): MeshBasicMaterial =>
  new MeshBasicMaterial({ color: colour, transparent: true, depthWrite: false });

export const createDust = (): Dust => {
  const group = new Group();
  const cube = new BoxGeometry();
  const paints = new Map<string, MeshBasicMaterial>();
  const grains = pipe(
    Arr.makeBy(LIMIT, () => new Mesh(cube, paints.getOrInsertComputed(FALLBACK, paintOf))),
    Arr.map((grain) => {
      grain.visible = false;
      grain.layers.set(DETAIL_LAYER);
      group.add(grain);
      return grain;
    }),
  );
  return {
    group,
    show: (sparks): void => {
      for (const [index, grain] of grains.entries()) {
        const spark = Arr.get(sparks, index);
        grain.visible = Option.isSome(spark);
        for (const { at, size, colour } of Option.toArray(spark)) {
          grain.material = paints.getOrInsertComputed(colour, paintOf);
          grain.position.copy(at);
          grain.scale.setScalar(size);
        }
      }
    },
  };
};
