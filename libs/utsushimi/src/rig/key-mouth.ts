import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { Branch } from "#/branch.ts";
import { ONE, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Values, Vec } from "#/vec.ts";

import type { Group } from "./group.ts";
import type { Drawn } from "./key-quad.ts";
import { MOUTH_COLUMNS, MOUTH_GRID, MouthOutline, MouthQuad } from "./mouth-quad.ts";
import { MouthMods, MouthShape } from "./mouth-shape.ts";
import type { ShapeMod, Sums } from "./mouth-shape.ts";
import type { AvatarSpec, Layer, VowelShape } from "./spec.ts";

/** @hime5 utsushimi.key-mouth.mouth */
const MOUTH = { tiny: 1e-4, openFrom: 0.03, openTo: 0.2, visible: 0.004 };

export const shapeModOf = (shape: VowelShape): ShapeMod => ({
  open: shape.open ?? ONE,
  width: shape.width ?? ONE,
  offset: shape.offset ?? ZERO,
});

/** @hime5 utsushimi.key-mouth.point */
const point = new Vec();

/** @hime5 utsushimi.key-mouth.fade */
interface Fade {
  readonly open: number;
  readonly line: number;
  readonly fade: number;
}

const openPicture = (weight: number, sums: Fade): number => {
  if (sums.line <= MOUTH.tiny && sums.open > MOUTH.tiny) {
    return weight / sums.open;
  }
  return Branch.pick(sums.open > MOUTH.tiny, (weight / sums.open) * sums.fade, ZERO);
};

const linePicture = (weight: number, sums: Fade): number => {
  if (sums.open <= MOUTH.tiny) {
    return weight / (sums.line || ONE);
  }
  return Branch.pick(sums.line > MOUTH.tiny, (weight / sums.line) * (ONE - sums.fade), ZERO);
};

const pictureOf = (quad: MouthQuad, weight: number, sums: Fade): number =>
  Branch.pick(quad.open, openPicture(weight, sums), linePicture(weight, sums));

const powersOf = (
  shown: readonly MouthQuad[],
  sharp: number,
): { readonly sum: number; readonly powered: number } => {
  let sum = ZERO;
  let powered = ZERO;
  for (const quad of shown) {
    sum += quad.weight;
    powered += quad.weight ** sharp;
  }
  return { sum, powered };
};

/** @hime5 utsushimi.key-mouth.key-targets */
export interface KeyTargets {
  readonly get: (name: string) => number;
}

/** @hime5 utsushimi.key-mouth.key-mouth-parts */
export interface KeyMouthParts {
  readonly quads: readonly MouthQuad[];
  readonly closed: MouthQuad;
  readonly group: Group;
  readonly sharp: number;
  readonly mods: ReadonlyMap<string, ShapeMod>;
}

export class KeyMouth {
  readonly #parts: KeyMouthParts;
  readonly #names: readonly string[];
  readonly #shape: MouthShape;
  readonly #weights = new Map<string, number>();

  public constructor(parts: KeyMouthParts) {
    this.#parts = parts;
    this.#names = pipe(
      parts.quads,
      Arr.map((quad) => quad.name),
    );
    this.#shape = new MouthShape(parts.closed.outline.upper.length);
    for (const name of this.#names) {
      this.#weights.set(name, Number(name === "closed"));
    }
  }

  public get names(): readonly string[] {
    return this.#names;
  }

  public readonly has = (name: string): boolean => this.#weights.has(name);

  public readonly isOpen = (name: string): boolean =>
    pipe(
      this.#parts.quads,
      Arr.some((quad) => quad.name === name && quad.open),
    );

  public readonly step = (
    target: KeyTargets,
    at: { readonly dt: number; readonly rate: number },
  ): void => {
    let sum = ZERO;
    for (const name of this.#names) {
      sum += Math.max(target.get(name), ZERO);
    }
    this.#follow(target, { sum, follow: ONE - Math.exp(-at.dt * at.rate) });
  };

  public readonly update = (): void => {
    const sums = this.#shape.blend(this.#parts.quads, this.#weightOf);
    this.#shape.modulate(
      MouthMods.of(this.#names, { weightOf: this.#weightOf, mods: this.#parts.mods }),
      this.#parts.closed.outline,
    );
    this.#weighPictures(sums);
    this.#sharpen();
  };

  public readonly draw = (): readonly Drawn[] => {
    const drawn: Drawn[] = [];
    for (const quad of this.#parts.quads) {
      if (quad.weight > MOUTH.visible) {
        this.#place(quad);
        drawn.push({ layer: quad.layer, strip: quad.strip, alpha: quad.weight });
      }
    }
    return drawn;
  };

  readonly #weightOf = (name: string): number => this.#weights.get(name) ?? ZERO;

  readonly #follow = (
    target: KeyTargets,
    at: { readonly sum: number; readonly follow: number },
  ): void => {
    let total = ZERO;
    for (const [name, weight] of this.#weights) {
      const goal = Branch.pick(
        at.sum > MOUTH.tiny,
        Math.max(target.get(name), ZERO) / at.sum,
        Number(name === "closed"),
      );
      const next = weight + (goal - weight) * at.follow;
      this.#weights.set(name, next);
      total += next;
    }
    for (const [name, weight] of this.#weights) {
      this.#weights.set(name, weight / (total || ONE));
    }
  };

  readonly #weighPictures = (sums: Sums): void => {
    const fade = Num.sstep(MOUTH.openFrom, MOUTH.openTo, sums.open);
    for (const quad of this.#parts.quads) {
      quad.weigh(pictureOf(quad, this.#weightOf(quad.name), { ...sums, fade }));
    }
  };

  readonly #sharpen = (): void => {
    const { sharp, quads } = this.#parts;
    if (sharp <= ZERO) {
      return;
    }
    const shown = pipe(
      quads,
      Arr.filter((quad) => quad.open && quad.weight > ZERO),
    );
    const { sum, powered } = powersOf(shown, sharp);
    if (powered > ZERO) {
      for (const quad of shown) {
        quad.weigh((sum * quad.weight ** sharp) / powered);
      }
    }
  };

  readonly #place = (quad: MouthQuad): void => {
    const shape = this.#shape;
    for (let column = ZERO; column < MOUTH_COLUMNS; column += ONE) {
      const place = Values.read(quad.places, column);
      const x = MouthOutline.x(shape, place);
      const rows = MouthOutline.rows(shape, Num.clamp(place, ZERO, ONE));
      for (let row = ZERO; row < MOUTH_GRID.rows; row += ONE) {
        this.#parts.group.apply(point.set(x, Values.at(rows, row)));
        quad.strip.positions.set([point.x, point.y], (column * MOUTH_GRID.rows + row) * TWO);
      }
    }
  };
}

const quadsOf = (spec: AvatarSpec, byName: ReadonlyMap<string, Layer>): readonly MouthQuad[] => {
  const entries = pipe(
    Option.fromNullishOr(spec.keyMouth),
    Option.map((keyMouth) => Rec.toEntries(keyMouth.keys)),
    Option.getOrElse(() => []),
  );
  const quads: MouthQuad[] = [];
  for (const [name, shape] of entries) {
    Option.map(Option.fromNullishOr(byName.get(`口キー_${name}`)), (layer) => {
      quads.push(new MouthQuad(name, { layer, shape }));
    });
  }
  return quads;
};

/** @hime5 utsushimi.key-mouth.key-mouths */
export const KeyMouths = { quadsOf };
