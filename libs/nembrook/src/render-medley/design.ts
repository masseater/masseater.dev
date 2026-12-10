import { Array as Arr, Order, Schema, pipe } from "effect";

/** @hime5 nembrook.render-medley.design.design-block-schema */
export const DesignBlockSchema = Schema.Struct({
  layer: Schema.Int,
  song: Schema.String,
  srcBar: Schema.Int,
  bars: Schema.Int,
  at: Schema.Int,
  shift: Schema.Int,
});

/** @hime5 nembrook.render-medley.design.design-schema */
export const DesignSchema = Schema.Struct({
  bpm: Schema.Finite,
  bars: Schema.Int,
  blocks: Schema.Array(DesignBlockSchema),
});

export type DesignBlock = typeof DesignBlockSchema.Type;

export type Design = typeof DesignSchema.Type;

/** @hime5 nembrook.design.base-layer */
const BASE_LAYER = 0;

const byAt = Order.mapInput(Order.Number, (block: DesignBlock) => block.at);

export const sectionsOf = (design: Design): readonly DesignBlock[] =>
  pipe(
    design.blocks,
    Arr.filter((block) => block.layer === BASE_LAYER),
    (blocks) => Arr.sort(blocks, byAt),
  );

export const guestsOf = (design: Design): readonly DesignBlock[] =>
  pipe(
    design.blocks,
    Arr.filter((block) => block.layer !== BASE_LAYER),
    (blocks) => Arr.sort(blocks, byAt),
  );

/** @hime5 nembrook.design.one */
const ONE = 1;

export const hotBars = (design: Design): ReadonlySet<number> =>
  new Set(
    pipe(
      guestsOf(design),
      Arr.flatMap((guest) => Arr.range(guest.at, guest.at + guest.bars - ONE)),
    ),
  );
