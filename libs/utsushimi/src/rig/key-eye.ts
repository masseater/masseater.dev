import { Array as Arr, Option, pipe } from "effect";

import { Branch } from "#/branch.ts";
import { ONE, THREE, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Values, Vec } from "#/vec.ts";
import { Weights } from "#/weights.ts";

import type { KeyEyeParts } from "./key-eye-build.ts";
import { ROWS } from "./key-quad.ts";
import type { Drawn, KeyQuad, LidShape } from "./key-quad.ts";
import { KeyWeights } from "./key-weights.ts";
import type { Axes } from "./key-weights.ts";

/** @hime5 utsushimi.key-eye.eye */
const EYE = {
  wide: 1.2,
  wideSpan: 0.2,
  lidGap: 2,
  dip: 4,
  rise: 1.5,
  flat: 2,
  cornerFrom: 0.62,
  cornerTo: 0.92,
  visible: 0.004,
};

const { read } = Values;

/** @hime5 utsushimi.key-eye.eye-input */
export interface EyeInput {
  readonly open: number;
  readonly smile: number;
  readonly tilt: number;
  readonly jito: number;
  readonly shut: number;
}

/** @hime5 utsushimi.key-eye.eye-map */
export interface EyeMap {
  readonly lashX: (x: number) => number;
  readonly apply: (at: Vec) => void;
}

/** @hime5 utsushimi.key-eye.lids */
export interface Lids {
  readonly upper: Float32Array;
  readonly lower: Float32Array;
}

/** @hime5 utsushimi.key-eye.column */
interface Column {
  readonly top: number;
  readonly bottom: number;
  readonly lid: number;
  readonly restTop: number;
  readonly restBottom: number;
  readonly shape: LidShape;
  readonly index: number;
  readonly above: number;
}

const rowY = (row: number, at: Column): number => {
  const keyTop = read(at.shape.top, at.index);
  const top = keyTop + (at.top - keyTop) * at.above;
  const span = at.lid - at.bottom;
  const rows = [
    at.restTop + (at.top - keyTop) * at.above,
    top,
    (top + at.bottom) / TWO,
    at.bottom,
    at.bottom + span / THREE,
    at.bottom + (TWO * span) / THREE,
    at.lid,
  ];
  if (row < rows.length) {
    return Values.at(rows, row);
  }
  const keyBottom = read(at.shape.bottom, at.index);
  return (
    at.restBottom +
    (at.lid - Math.max(read(at.shape.lid, at.index), Math.max(keyBottom, keyTop + ONE)))
  );
};

/** @hime5 utsushimi.key-eye.point */
const point = new Vec();

export class KeyEye {
  readonly #parts: KeyEyeParts;
  readonly #count: number;
  readonly #top: Float32Array;
  readonly #bottom: Float32Array;
  readonly #lid: Float32Array;
  readonly #lines = new Weights();
  readonly #pictures = new Weights();
  #apert = ONE;

  public constructor(parts: KeyEyeParts, count: number) {
    this.#parts = parts;
    this.#count = count;
    this.#top = new Float32Array(count);
    this.#bottom = new Float32Array(count);
    this.#lid = new Float32Array(count);
  }

  public get apert(): number {
    return this.#apert;
  }

  public readonly update = (input: EyeInput, lids: Lids): void => {
    const axes = this.#axesOf(input);
    const { base } = this.#parts;
    KeyWeights.lineWeights(this.#lines, { base, axes });
    this.#accumulate(axes);
    this.#settle(lids);
    KeyWeights.pictureWeights(this.#pictures, { base, axes });
    for (const [name, quad] of this.#parts.quads) {
      quad.weigh(this.#pictures.get(name));
    }
  };

  public readonly under = (map: EyeMap): readonly Drawn[] => {
    const { crease, under, corner } = this.#parts;
    const drawn: Drawn[] = pipe(
      [crease, under],
      Arr.getSomes,
      Arr.map((quad) => this.#placed(quad, { dy: ZERO, map, alpha: ONE })),
    );
    const alpha = Num.sstep(EYE.cornerFrom, EYE.cornerTo, this.#apert);
    if (Option.isSome(corner) && alpha > EYE.visible) {
      drawn.push(this.#placed(corner.value, { dy: ZERO, map, alpha }));
    }
    return drawn;
  };

  public readonly lash = (dy: number, map: EyeMap): readonly Drawn[] => {
    const drawn: Drawn[] = [];
    for (const quad of this.#parts.quads.values()) {
      if (quad.weight > EYE.visible) {
        drawn.push(this.#placed(quad, { dy, map, alpha: quad.weight }));
      }
    }
    return drawn;
  };

  readonly #has = (name: string): boolean => this.#parts.quads.has(name);

  readonly #axesOf = (input: EyeInput): Axes => {
    const clamped = Num.clamp(input.open, ZERO, EYE.wide);
    const raw = Math.min(clamped, ONE);
    const smiles = this.#has("smileClosed") && this.#has("smileNarrow");
    return {
      open: this.#restOf(clamped),
      raw,
      smile: Number(smiles) * Num.clamp(input.smile, ZERO, ONE),
      sad: Number(this.#has("sad")) * Num.clamp(-input.tilt, ZERO, ONE) * raw,
      glare: Number(this.#has("glare")) * Num.clamp(input.tilt, ZERO, ONE) * raw,
      jito: Number(this.#has("jito")) * Num.clamp(input.jito, ZERO, ONE) * raw,
      shut: Number(this.#has("shut")) * Num.clamp(input.shut, ZERO, ONE),
    };
  };

  readonly #restOf = (open: number): number => {
    const { rest } = this.#parts;
    if (rest >= ONE) {
      return open;
    }
    if (open <= ONE) {
      return open * rest;
    }
    return rest + ((open - ONE) * (EYE.wide - rest)) / EYE.wideSpan;
  };

  readonly #add = (shape: LidShape, weight: number): void => {
    if (weight === ZERO) {
      return;
    }
    for (let index = ZERO; index < this.#count; index += ONE) {
      this.#top[index] = read(this.#top, index) + weight * read(shape.top, index);
      this.#bottom[index] = read(this.#bottom, index) + weight * read(shape.bottom, index);
      this.#lid[index] = read(this.#lid, index) + weight * read(shape.lid, index);
    }
  };

  readonly #shapeOf = (name: string): Option.Option<LidShape> =>
    Option.map(Option.fromNullishOr(this.#parts.quads.get(name)), (quad) => quad.shape);

  readonly #accumulate = (axes: Axes): void => {
    this.#top.fill(ZERO);
    this.#bottom.fill(ZERO);
    this.#lid.fill(ZERO);
    for (const [name, weight] of this.#lines.entries()) {
      if (weight !== ZERO) {
        Option.map(this.#shapeOf(name), (shape) => {
          this.#add(shape, weight);
        });
      }
    }
    const mood = axes.sad + axes.glare + axes.jito;
    if (mood > ZERO) {
      this.#add(this.#parts.open.shape, -mood);
      this.#addMood(axes);
    }
  };

  readonly #addMood = (axes: Axes): void => {
    for (const [name, weight] of [
      ["sad", axes.sad],
      ["glare", axes.glare],
      ["jito", axes.jito],
    ] as const) {
      if (weight !== ZERO) {
        Option.map(this.#shapeOf(name), (shape) => {
          this.#add(shape, weight);
        });
      }
    }
  };

  readonly #settle = (lids: Lids): void => {
    let apert = ZERO;
    let full = ZERO;
    const open = this.#parts.open.shape;
    for (let index = ZERO; index < this.#count; index += ONE) {
      apert += this.#settleColumn(index, lids);
      full += read(open.lid, index) - read(open.bottom, index);
    }
    this.#apert = apert / Math.max(full, ONE);
  };

  readonly #merge = (index: number): void => {
    const top = this.#top;
    const bottom = this.#bottom;
    const lid = this.#lid;
    if (read(lid, index) < read(bottom, index)) {
      const middle = (read(lid, index) + read(bottom, index)) / TWO;
      lid[index] = middle;
      bottom[index] = middle;
    }
    if (read(top, index) > read(bottom, index) - EYE.lidGap) {
      top[index] = read(bottom, index) - EYE.lidGap;
    }
  };

  readonly #settleColumn = (index: number, lids: Lids): number => {
    this.#merge(index);
    const bottom = read(this.#bottom, index);
    const lid = read(this.#lid, index);
    const height = lid - bottom;
    lids.upper[index] = bottom - Math.min(EYE.dip, height);
    lids.lower[index] = Math.max(lid + Math.min(EYE.rise, height), read(lids.upper, index));
    return height;
  };

  readonly #placed = (
    quad: KeyQuad,
    at: { readonly dy: number; readonly map: EyeMap; readonly alpha: number },
  ): Drawn => {
    for (let index = ZERO; index <= quad.columns; index += ONE) {
      this.#placeColumn(quad, { index, dy: at.dy, map: at.map });
    }
    return { layer: quad.layer, strip: quad.strip, alpha: at.alpha };
  };

  readonly #placeColumn = (
    quad: KeyQuad,
    at: { readonly index: number; readonly dy: number; readonly map: EyeMap },
  ): void => {
    const column = quad.column[at.index] ?? ZERO;
    const first = at.index * ROWS;
    const bottom = read(this.#bottom, column);
    const flat = read(quad.shape.lid, column) - read(quad.shape.bottom, column) < EYE.flat;
    const parts: Column = {
      top: read(this.#top, column),
      bottom,
      lid: Branch.pick(flat, bottom, read(this.#lid, column)),
      restTop: read(quad.rest, first * TWO + ONE),
      restBottom: read(quad.rest, (first + ROWS - ONE) * TWO + ONE),
      shape: quad.shape,
      index: column,
      above: quad.above,
    };
    const x = at.map.lashX(read(quad.rest, first * TWO));
    for (let row = ZERO; row < ROWS; row += ONE) {
      at.map.apply(point.set(x, rowY(row, parts) + at.dy));
      quad.strip.positions.set([point.x, point.y], (first + row) * TWO);
    }
  };
}
