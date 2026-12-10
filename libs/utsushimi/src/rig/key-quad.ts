import { ONE, THREE, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Values } from "#/vec.ts";

import type { KeyEyeShape, Layer } from "./spec.ts";

/** @hime5 utsushimi.key-quad.rows */
export const ROWS = 8;

/** @hime5 utsushimi.key-quad.quad */
const QUAD = { cellWidth: 9, minColumns: 6 };

const { read } = Values;

/** @hime5 utsushimi.key-quad.lid-shape */
export interface LidShape {
  readonly top: Float32Array;
  readonly bottom: Float32Array;
  readonly lid: Float32Array;
  readonly closed: boolean;
}

export const lidShapeOf = (shape: KeyEyeShape): LidShape => ({
  top: Float32Array.from(shape.top),
  bottom: Float32Array.from(shape.bottom),
  lid: Float32Array.from(shape.lid),
  closed: shape.closed === true,
});

/** @hime5 utsushimi.key-quad.drawn */
export interface Drawn {
  readonly layer: Layer;
  readonly strip: Strip;
  readonly alpha: number;
}

/** @hime5 utsushimi.key-quad.strip */
export interface Strip {
  readonly positions: Float32Array;
  readonly uvs: Float32Array;
  readonly indices: Uint16Array;
}

const rowsOf = (shape: LidShape, column: number, layer: Layer): readonly number[] => {
  const top = read(shape.top, column);
  const bottom = Math.max(read(shape.bottom, column), top + ONE);
  const lid = Math.max(read(shape.lid, column), bottom);
  return [
    Math.min(layer.top, top - ONE),
    top,
    (top + bottom) / TWO,
    bottom,
    bottom + (lid - bottom) / THREE,
    bottom + (TWO * (lid - bottom)) / THREE,
    lid,
    Math.max(layer.top + layer.height, lid + ONE),
  ];
};

const indicesOf = (columns: number): Uint16Array => {
  const indices: number[] = [];
  for (let column = ZERO; column < columns; column += ONE) {
    for (let row = ZERO; row < ROWS - ONE; row += ONE) {
      const vertex = column * ROWS + row;
      indices.push(
        vertex,
        vertex + ROWS,
        vertex + ONE,
        vertex + ONE,
        vertex + ROWS,
        vertex + ROWS + ONE,
      );
    }
  }
  return Uint16Array.from(indices);
};

/** @hime5 utsushimi.key-quad.eye-span */
export interface EyeSpan {
  readonly left: number;
  readonly count: number;
}

/** @hime5 utsushimi.key-quad.built */
interface Built {
  readonly columns: number;
  readonly column: Int16Array;
  readonly rest: Float32Array;
  readonly strip: Strip;
}

const fillColumn = (
  index: number,
  parts: {
    readonly layer: Layer;
    readonly shape: LidShape;
    readonly eye: EyeSpan;
    readonly built: Built;
  },
): void => {
  const { layer, built } = parts;
  const x = layer.left + (layer.width * index) / built.columns;
  const column = Num.clamp(Math.round(x - parts.eye.left), ZERO, parts.eye.count - ONE);
  built.column.set([column], index);
  const rows = rowsOf(parts.shape, column, layer);
  for (let row = ZERO; row < ROWS; row += ONE) {
    const vertex = (index * ROWS + row) * TWO;
    const y = Values.at(rows, row);
    built.rest.set([x, y], vertex);
    built.strip.uvs.set([index / built.columns, (y - layer.top) / layer.height], vertex);
  }
};

const build = (parts: {
  readonly layer: Layer;
  readonly shape: LidShape;
  readonly eye: EyeSpan;
}): Built => {
  const columns = Math.max(QUAD.minColumns, Math.ceil(parts.layer.width / QUAD.cellWidth));
  const vertices = (columns + ONE) * ROWS;
  const built: Built = {
    columns,
    column: new Int16Array(columns + ONE),
    rest: new Float32Array(vertices * TWO),
    strip: {
      positions: new Float32Array(vertices * TWO),
      uvs: new Float32Array(vertices * TWO),
      indices: indicesOf(columns),
    },
  };
  for (let index = ZERO; index <= columns; index += ONE) {
    fillColumn(index, { ...parts, built });
  }
  return built;
};

export class KeyQuad {
  public readonly name: string;
  public readonly layer: Layer;
  public readonly shape: LidShape;
  public readonly above: number;
  public readonly columns: number;
  public readonly column: Int16Array;
  public readonly rest: Float32Array;
  public readonly strip: Strip;
  #weight = ZERO;

  public constructor(
    name: string,
    parts: {
      readonly layer: Layer;
      readonly shape: LidShape;
      readonly above: number;
      readonly eye: EyeSpan;
    },
  ) {
    this.name = name;
    this.layer = parts.layer;
    this.shape = parts.shape;
    this.above = parts.above;
    ({
      columns: this.columns,
      column: this.column,
      rest: this.rest,
      strip: this.strip,
    } = build(parts));
  }

  public get weight(): number {
    return this.#weight;
  }

  public readonly weigh = (weight: number): void => {
    this.#weight = weight;
  };
}
