import { ONE, TWO, ZERO } from "#/consts.ts";

import type { MeshData } from "./mesh.ts";

/** @hime5 utsushimi.grid.rect */
export interface Rect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** @hime5 utsushimi.grid.grid-data */
export interface GridData extends MeshData {
  readonly rest: Float32Array;
}

/** @hime5 utsushimi.grid.shape */
interface Shape {
  readonly columns: number;
  readonly rows: number;
}

const gridIndices = ({ columns, rows }: Shape): Uint16Array => {
  const indices: number[] = [];
  for (let row = ZERO; row < rows; row += ONE) {
    for (let column = ZERO; column < columns; column += ONE) {
      const at = row * (columns + ONE) + column;
      indices.push(
        at,
        at + ONE,
        at + columns + ONE,
        at + ONE,
        at + columns + TWO,
        at + columns + ONE,
      );
    }
  }
  return Uint16Array.from(indices);
};

const gridPoints = (
  rect: Rect,
  { columns, rows }: Shape,
): readonly [Float32Array, Float32Array] => {
  const count = (columns + ONE) * (rows + ONE);
  const rest = new Float32Array(count * TWO);
  const uvs = new Float32Array(count * TWO);
  for (let at = ZERO; at < count; at += ONE) {
    const column = at % (columns + ONE);
    const row = Math.floor(at / (columns + ONE));
    rest.set(
      [rect.left + (rect.width * column) / columns, rect.top + (rect.height * row) / rows],
      at * TWO,
    );
    uvs.set([column / columns, row / rows], at * TWO);
  }
  return [rest, uvs];
};

const gridData = (rect: Rect, cell: number): GridData => {
  const shape = {
    columns: Math.max(TWO, Math.ceil(rect.width / cell)),
    rows: Math.max(TWO, Math.ceil(rect.height / cell)),
  };
  const [rest, uvs] = gridPoints(rect, shape);
  return { rest, uvs, positions: new Float32Array(rest.length), indices: gridIndices(shape) };
};

/** @hime5 utsushimi.grid.grid */
export const Grid = { data: gridData };
