import { Option } from "effect";

/** @hime5 daw-view.scroller.slack */
const SLACK = 1.5;

/** @hime5 daw-view.scroller.near */
const NEAR = 3;

/** @hime5 daw-view.scroller */
export interface Scroller {
  readonly node: HTMLElement;
  readonly moveTo: (left: number) => void;
  readonly settle: () => boolean;
}

export const createScroller = (node: HTMLElement): Scroller => {
  let expected = Option.none<number>();
  return {
    node,
    moveTo: (left): void => {
      if (Math.abs(node.scrollLeft - left) > SLACK) {
        expected = Option.some(left);
        node.scrollLeft = left;
      }
    },
    settle: (): boolean => {
      const own = Option.exists(expected, (left) => Math.abs(node.scrollLeft - left) < NEAR);
      if (own) {
        expected = Option.none();
      }
      return own;
    },
  };
};
