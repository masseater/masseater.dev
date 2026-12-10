import { Option, Schema, Number as Num } from "effect";

import type { TapeSource, TrackBlock } from "#/live/player.ts";
import { DeliverySchema } from "#/live/protocol.ts";

import type { Link } from "./link.ts";

/** @hime5 daw-view.tape-reader.ahead */
const AHEAD = 8;

/** @hime5 daw-view.tape-reader.behind */
const BEHIND = 1;

/** @hime5 daw-view.tape-reader.unset */
const UNSET = -2;

/** @hime5 daw-view.tape-reader.first */
const FIRST = 0;

/** @hime5 daw-view.tape-reader.step */
const STEP = 1;

/** @hime5 daw-view.tape-reader.nothing */
const NOTHING: readonly TrackBlock[] = [];

/** @hime5 daw-view.live.tape-reader */
export interface TapeReader extends TapeSource {
  readonly ready: (frame: number) => boolean;
}

/** @hime5 daw-view.live.tape-reader.tape-layout */
export interface TapeLayout {
  readonly link: Link;
  readonly frames: number;
  readonly blocks: number;
}

const deliveryOf = Schema.decodeUnknownOption(DeliverySchema);

const near =
  (center: number) =>
  (index: number): boolean =>
    Num.between(index, { minimum: center - BEHIND, maximum: center + AHEAD });

/** @hime5 daw-view.live.tape-reader.marks */
interface Marks {
  readonly at: number;
  readonly pin: number;
}

/** @hime5 daw-view.live.tape-reader.holding */
interface Holding {
  readonly keep: (marks: Marks, center: number) => void;
  readonly heldAt: (index: number) => Option.Option<readonly TrackBlock[]>;
}

const holdingOf = ({ link, blocks }: TapeLayout): Holding => {
  const held = new Map<number, Option.Option<readonly TrackBlock[]>>();
  link.listen((data) => {
    const delivery = deliveryOf(data);
    if (Option.isSome(delivery) && held.has(delivery.value.block)) {
      held.set(delivery.value.block, Option.some(delivery.value.tracks));
    }
  });
  return {
    keep: (marks, center): void => {
      for (const index of held.keys()) {
        if (!near(marks.at)(index) && !near(marks.pin)(index)) {
          held.delete(index);
        }
      }
      for (
        let index = Math.max(FIRST, center);
        index <= center + AHEAD && index < blocks;
        index += STEP
      ) {
        if (!held.has(index)) {
          held.set(index, Option.none());
          link.send({ want: index });
        }
      }
    },
    heldAt: (index) => Option.flatten(Option.fromUndefinedOr(held.get(index))),
  };
};

export const tapeReaderOf = (layout: TapeLayout): TapeReader => {
  const { keep, heldAt } = holdingOf(layout);
  const marks = { at: UNSET, pin: UNSET };
  return {
    frames: layout.frames,
    block: (index): readonly TrackBlock[] => {
      if (index !== marks.at) {
        marks.at = index;
        keep(marks, index);
      }
      return Option.getOrElse(heldAt(index), () => NOTHING);
    },
    ready: (frame): boolean => {
      const index = Math.floor(frame / layout.frames);
      if (index !== marks.pin) {
        marks.pin = index;
        keep(marks, index);
      }
      return (
        Option.isSome(heldAt(index)) &&
        (index + STEP >= layout.blocks || Option.isSome(heldAt(index + STEP)))
      );
    },
  };
};

/** @hime5 daw-view.tape-reader.no-tape */
export const NO_TAPE: TapeReader = {
  frames: STEP,
  block: () => NOTHING,
  ready: () => true,
};
