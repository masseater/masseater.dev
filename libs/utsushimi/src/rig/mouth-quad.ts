import { ONE, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Values } from "#/vec.ts";

import type { Strip } from "./key-quad.ts";
import type { KeyMouthShape, Layer } from "./spec.ts";

/** @hime5 utsushimi.mouth-quad.mouth-grid */
export const MOUTH_GRID = { columns: 24, rows: 7, padX: 9, padY: 7, stroke: 6 };

const { read } = Values;

/** @hime5 utsushimi.mouth-quad.mouth-columns */
export const MOUTH_COLUMNS = MOUTH_GRID.columns + TWO + ONE;

/** @hime5 utsushimi.mouth-quad.before */
const BEFORE = -ONE;

/** @hime5 utsushimi.mouth-quad.after */
const AFTER = TWO;

/** @hime5 utsushimi.mouth-quad.outline */
export interface Outline {
  readonly left: number;
  readonly right: number;
  readonly upper: Float32Array;
  readonly lower: Float32Array;
}

const outlineRows = (outline: Outline, along: number): readonly number[] => {
  const count = outline.upper.length;
  const at = along * (count - ONE);
  const index = Math.min(Math.floor(at), count - TWO);
  const ratio = at - index;
  const upper = Num.lerp(read(outline.upper, index), read(outline.upper, index + ONE), ratio);
  const lower = Math.max(
    Num.lerp(read(outline.lower, index), read(outline.lower, index + ONE), ratio),
    upper + ONE,
  );
  const stroke = Math.min(MOUTH_GRID.stroke, (lower - upper) / TWO);
  return [
    upper - MOUTH_GRID.padY,
    upper,
    upper + stroke,
    (upper + lower) / TWO,
    lower - stroke,
    lower,
    lower + MOUTH_GRID.padY,
  ];
};

const outlineX = (outline: Outline, place: number): number => {
  if (place < ZERO) {
    return outline.left - MOUTH_GRID.padX;
  }
  if (place > ONE) {
    return outline.right + MOUTH_GRID.padX;
  }
  return outline.left + (outline.right - outline.left) * place;
};

const placeOf = (column: number): number => {
  if (column === ZERO) {
    return BEFORE;
  }
  if (column === MOUTH_COLUMNS - ONE) {
    return AFTER;
  }
  return Num.clamp((column - ONE) / MOUTH_GRID.columns, ZERO, ONE);
};

const indicesOf = (): Uint16Array => {
  const indices: number[] = [];
  const { rows } = MOUTH_GRID;
  for (let column = ZERO; column < MOUTH_COLUMNS - ONE; column += ONE) {
    for (let row = ZERO; row < rows - ONE; row += ONE) {
      const vertex = column * rows + row;
      indices.push(
        vertex,
        vertex + rows,
        vertex + ONE,
        vertex + ONE,
        vertex + rows,
        vertex + rows + ONE,
      );
    }
  }
  return Uint16Array.from(indices);
};

const uvsOf = (outline: Outline, layer: Layer): Float32Array => {
  const uvs = new Float32Array(MOUTH_COLUMNS * MOUTH_GRID.rows * TWO);
  for (let column = ZERO; column < MOUTH_COLUMNS; column += ONE) {
    const place = placeOf(column);
    const x = outlineX(outline, place);
    const rows = outlineRows(outline, Num.clamp(place, ZERO, ONE));
    for (let row = ZERO; row < MOUTH_GRID.rows; row += ONE) {
      uvs.set(
        [(x - layer.left) / layer.width, (Values.at(rows, row) - layer.top) / layer.height],
        (column * MOUTH_GRID.rows + row) * TWO,
      );
    }
  }
  return uvs;
};

export class MouthQuad {
  public readonly name: string;
  public readonly layer: Layer;
  public readonly outline: Outline;
  public readonly open: boolean;
  public readonly places: Float32Array;
  public readonly strip: Strip;
  #weight = ZERO;

  public constructor(
    name: string,
    parts: { readonly layer: Layer; readonly shape: KeyMouthShape },
  ) {
    const { layer, shape } = parts;
    this.name = name;
    this.layer = layer;
    this.outline = {
      left: shape.xa,
      right: shape.xb,
      upper: Float32Array.from(shape.upper),
      lower: Float32Array.from(shape.lower),
    };
    this.open = shape.open === true;
    this.places = new Float32Array(MOUTH_COLUMNS);
    for (let column = ZERO; column < MOUTH_COLUMNS; column += ONE) {
      this.places[column] = placeOf(column);
    }
    this.strip = {
      positions: new Float32Array(MOUTH_COLUMNS * MOUTH_GRID.rows * TWO),
      uvs: uvsOf(this.outline, layer),
      indices: indicesOf(),
    };
  }

  public get weight(): number {
    return this.#weight;
  }

  public readonly weigh = (weight: number): void => {
    this.#weight = weight;
  };
}

/** @hime5 utsushimi.mouth-quad.mouth-outline */
export const MouthOutline = { rows: outlineRows, x: outlineX };
