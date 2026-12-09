import { Array as Arr, pipe, Number as Num } from "effect";
import { MathUtils, Vector3 } from "three";
import type { Camera, Object3D } from "three";

import { specOf } from "#/facility/index.ts";
import type { FacilityKind } from "#/facility/index.ts";
import type { Board } from "#/screen/index.ts";

/** @hime5 tactics-base.sighting.box */
export type Box = Readonly<{ left: number; bottom: number; right: number; top: number }>;

/** @hime5 tactics-base.sighting.sighting */
export type Sighting = Readonly<{ box: Box; seen: boolean }>;

/** @hime5 tactics-base.sighting.fixture */
export type Fixture = Readonly<{ kind: FacilityKind; accent: string; root: Object3D }>;

/** @hime5 tactics-base.sighting.pad */
const PAD = { side: 4, under: 3, edge: 3, least: 12 } as const;

/** @hime5 tactics-base.sighting.wide */
const WIDE = { width: 0.36, height: 0.72, edge: 8, gap: 0.05, drop: 0.55 } as const;

/** @hime5 tactics-base.sighting.tall */
const TALL = { margin: 8, height: 0.5, edge: 4 } as const;

/** @hime5 tactics-base.sighting.half */
const HALF = 2;

/** @hime5 tactics-base.sighting.unit */
const UNIT = 1;

/** @hime5 tactics-base.sighting.sides */
const SIDES = [-UNIT, UNIT] as const;

/** @hime5 tactics-base.sighting.levels */
const LEVELS = [UNIT - UNIT, UNIT] as const;

/** @hime5 tactics-base.sighting.none */
const NONE = 0;

const cornersOf = (kind: FacilityKind): readonly Vector3[] => {
  const { hit, height, scale } = specOf(kind);
  const [width = NONE, , depth = NONE] = hit.size;
  return pipe(
    SIDES,
    Arr.flatMap((side) =>
      pipe(
        SIDES,
        Arr.flatMap((back) =>
          pipe(
            LEVELS,
            Arr.map(
              (level) =>
                new Vector3(
                  hit.shiftX + (side * width) / HALF,
                  (level * height) / scale,
                  hit.shiftZ + (back * depth) / HALF,
                ),
            ),
          ),
        ),
      ),
    ),
  );
};

const centred = ({ width, height }: Board): Sighting => ({
  box: { left: width / HALF, right: width / HALF, bottom: height / HALF, top: height / HALF },
  seen: false,
});

const lowestOf = Arr.match({
  onEmpty: () => Number.POSITIVE_INFINITY,
  onNonEmpty: Arr.min(Num.Order),
});

const highestOf = Arr.match({
  onEmpty: () => Number.NEGATIVE_INFINITY,
  onNonEmpty: Arr.max(Num.Order),
});

const padded = (points: readonly Vector3[], { width, height }: Board): Box => {
  const across = pipe(
    points,
    Arr.map(({ x }) => ((x + UNIT) / HALF) * width),
  );
  const up = pipe(
    points,
    Arr.map(({ y }) => ((y + UNIT) / HALF) * height),
  );
  return {
    left: Math.max(PAD.edge, Math.floor(lowestOf(across)) - PAD.side),
    bottom: Math.max(PAD.edge, Math.floor(lowestOf(up)) - PAD.under),
    right: Math.min(width - PAD.side, Math.ceil(highestOf(across)) + PAD.side),
    top: Math.min(height - PAD.side, Math.ceil(highestOf(up)) + PAD.side),
  };
};

export const sight = (fixture: Fixture, board: Board, camera: Camera): Sighting => {
  const points = pipe(
    cornersOf(fixture.kind),
    Arr.map((corner) => fixture.root.localToWorld(corner).project(camera)),
  );
  const box = padded(points, board);
  const inside = pipe(
    points,
    Arr.every(({ z: depth }) => Math.abs(depth) <= UNIT),
  );
  if (inside && box.right - box.left > PAD.least && box.top - box.bottom > PAD.least) {
    return { box, seen: true };
  }
  return centred(board);
};

const wideWindow = ({ width, height }: Board, { box }: Sighting): Box => {
  const across = Math.round(width * WIDE.width);
  const up = Math.round(height * WIDE.height);
  const gap = Math.round(width * WIDE.gap);
  const middle = (box.bottom + box.top) / HALF;
  const bottom = MathUtils.clamp(
    Math.round(middle - up * WIDE.drop),
    WIDE.edge,
    height - up - WIDE.edge,
  );
  if ((box.left + box.right) / HALF < width / HALF) {
    const left = Math.min(width - across - WIDE.edge, box.right + gap);
    return { left, bottom, right: left + across, top: bottom + up };
  }
  const left = Math.max(WIDE.edge, box.left - gap - across);
  return { left, bottom, right: left + across, top: bottom + up };
};

const tallWindow = ({ width, height }: Board, { box }: Sighting): Box => {
  const up = Math.round(height * TALL.height);
  const frame = { left: TALL.edge, right: TALL.edge + width - TALL.margin };
  if ((box.bottom + box.top) / HALF > height / HALF) {
    return { ...frame, bottom: TALL.edge, top: TALL.edge + up };
  }
  return { ...frame, bottom: height - up - TALL.edge, top: height - TALL.edge };
};

export const windowFor = (board: Board, sighting: Sighting): Box => {
  if (board.wide) {
    return wideWindow(board, sighting);
  }
  return tallWindow(board, sighting);
};
