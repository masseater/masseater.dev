import { setWipe } from "#/entities/screen/index.ts";
import type { Board, Screen } from "#/entities/screen/index.ts";

const WIPE = { hold: 0.35, open: 0.8, until: 1.15, accent: "#e0b84a", kind: 0 } as const;
const LAND = { from: 0.55, over: 0.7, height: 5 } as const;
const HALF = 2;
const SQUARE = 2;
const ONE = 1;
const NONE = 0;

export const OPEN_FOR = LAND.from + LAND.over;

export const drawOpening = (screen: Screen, board: Board, age: number): boolean => {
  if (age >= WIPE.until) {
    return false;
  }
  screen.overlay.acc.value.set(WIPE.accent);
  setWipe(screen.overlay, board, {
    progress: ONE - Math.max(NONE, age - WIPE.hold) / WIPE.open,
    inverted: true,
    x: board.width / HALF,
    y: board.height / HALF,
    kind: WIPE.kind,
  });
  return true;
};

export const descentAt = (age: number): number =>
  LAND.height * (ONE - Math.min(ONE, (age - LAND.from) / LAND.over)) ** SQUARE;
