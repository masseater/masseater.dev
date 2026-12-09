import { Option, Number as Num } from "effect";

/** @hime5 mosaic.camera.cell-width */
export const CELL_WIDTH = 16;

/** @hime5 mosaic.camera.cell-height */
export const CELL_HEIGHT = 9;

/** @hime5 mosaic.camera.fit-margin */
const FIT_MARGIN = 0.94;

/** @hime5 mosaic.camera.min-zoom-of-fit */
const MIN_ZOOM_OF_FIT = 0.6;

/** @hime5 mosaic.camera.max-tile-pixels */
const MAX_TILE_PIXELS = 640;

/** @hime5 mosaic.camera.half */
const HALF = 0.5;

/** @hime5 mosaic.camera.first */
const FIRST = 0;

/** @hime5 mosaic.camera.size */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/** @hime5 mosaic.camera.point */
export interface Point {
  readonly left: number;
  readonly top: number;
}

/** @hime5 mosaic.camera.camera */
export interface Camera {
  readonly scale: number;
  readonly left: number;
  readonly top: number;
}

/** @hime5 mosaic.camera.grid */
export interface Grid {
  readonly cols: number;
  readonly rows: number;
}

/** @hime5 mosaic.camera.view */
export interface View {
  readonly viewport: Size;
  readonly grid: Grid;
}

const worldOf = ({ cols, rows }: Grid): Size => ({
  width: cols * CELL_WIDTH,
  height: rows * CELL_HEIGHT,
});

export const fitScale = ({ viewport, grid }: View): number => {
  const world = worldOf(grid);
  return Math.min(viewport.width / world.width, viewport.height / world.height) * FIT_MARGIN;
};

export const centeredOn = ({
  viewport,
  center,
  scale,
}: Readonly<{ viewport: Size; center: Point; scale: number }>): Camera => ({
  scale,
  left: viewport.width * HALF - center.left * scale,
  top: viewport.height * HALF - center.top * scale,
});

export const worldCenter = (grid: Grid): Point => {
  const world = worldOf(grid);
  return { left: world.width * HALF, top: world.height * HALF };
};

export const fitCamera = (view: View): Camera =>
  centeredOn({ viewport: view.viewport, center: worldCenter(view.grid), scale: fitScale(view) });

export const maxScale = (devicePixelRatio: number): number =>
  MAX_TILE_PIXELS / CELL_WIDTH / devicePixelRatio;

export const clampScale = ({
  scale,
  fit,
  max,
}: Readonly<{ scale: number; fit: number; max: number }>): number =>
  Num.clamp(scale, { minimum: fit * MIN_ZOOM_OF_FIT, maximum: max });

export const zoomAround = ({
  camera,
  point,
  scale,
}: Readonly<{ camera: Camera; point: Point; scale: number }>): Camera => ({
  scale,
  left: point.left - (point.left - camera.left) * (scale / camera.scale),
  top: point.top - (point.top - camera.top) * (scale / camera.scale),
});

export const toWorld = ({ camera, point }: Readonly<{ camera: Camera; point: Point }>): Point => ({
  left: (point.left - camera.left) / camera.scale,
  top: (point.top - camera.top) / camera.scale,
});

export const cellCenter = ({ cell, grid }: Readonly<{ cell: number; grid: Grid }>): Point => ({
  left: ((cell % grid.cols) + HALF) * CELL_WIDTH,
  top: (Math.floor(cell / grid.cols) + HALF) * CELL_HEIGHT,
});

const inGrid = ({ col, row, grid }: Readonly<{ col: number; row: number; grid: Grid }>): boolean =>
  col >= FIRST && row >= FIRST && col < grid.cols && row < grid.rows;

export const cellAt = ({
  camera,
  point,
  grid,
}: Readonly<{ camera: Camera; point: Point; grid: Grid }>): Option.Option<number> => {
  const world = toWorld({ camera, point });
  const col = Math.floor(world.left / CELL_WIDTH);
  const row = Math.floor(world.top / CELL_HEIGHT);
  return Option.liftPredicate(row * grid.cols + col, () => inGrid({ col, row, grid }));
};
