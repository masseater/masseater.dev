import { bounded, presetFor } from "#/view/index.ts";
import type { Framing } from "#/view/index.ts";

/** @hime5 tactics-base.lookout.lookout */
export type Lookout = Readonly<{
  frame: (aspect: number) => Framing;
  move: (change: (framing: Framing) => Framing) => void;
}>;

/** @hime5 tactics-base.lookout.shape */
type Shape = "tall" | "unset" | "wide";

/** @hime5 tactics-base.lookout.square */
const SQUARE = 1;

const shapeOf = (aspect: number): Shape => {
  if (aspect < SQUARE) {
    return "tall";
  }
  return "wide";
};

export const createLookout = (): Lookout => {
  let shape: Shape = "unset";
  let framing = presetFor(SQUARE);
  return {
    frame: (aspect): ReturnType<Lookout["frame"]> => {
      if (shapeOf(aspect) !== shape) {
        shape = shapeOf(aspect);
        framing = presetFor(aspect);
      }
      framing = bounded(framing, aspect);
      return framing;
    },
    move: (change): void => {
      framing = change(framing);
    },
  };
};
