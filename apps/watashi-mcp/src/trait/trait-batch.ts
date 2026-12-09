import {
  Array as Arr,
  DateTime,
  Effect,
  Number as Num,
  Option,
  Schema,
  String as Str,
  pipe,
} from "effect";

import { TRAIT_STEP_CHARACTERS } from "#/config/index.ts";
import type { TraitOrigin } from "#/db/index.ts";

import type { BatchSource } from "./trait-state.ts";

/** @hime5 watashi-mcp.trait.trait-batch.collected */
export type Collected = Readonly<{
  origin: TraitOrigin;
  batch: readonly BatchSource[];
  position: string;
}>;

export type Packing<Item> = Readonly<{
  origin: TraitOrigin;
  items: readonly Item[];
  batchOf: (item: Item) => readonly BatchSource[];
  positionOf: (item: Item) => Effect.Effect<string>;
}>;

type Packed<Item> = Readonly<{ items: readonly Item[]; size: number; full: boolean }>;

/** @hime5 watashi-mcp.trait-batch.settle-minutes */
const SETTLE_MINUTES = 1;

/** @hime5 watashi-mcp.trait-batch.settled-before */
export const settledBefore: Effect.Effect<string> = DateTime.now.pipe(
  Effect.map(DateTime.subtract({ minutes: SETTLE_MINUTES })),
  Effect.map(DateTime.formatIso),
);

/** @hime5 watashi-mcp.trait.trait-batch.row-position */
const RowPosition = Schema.Struct({ at: Schema.String, id: Schema.Int });

/** @hime5 watashi-mcp.trait.trait-batch.chunk-position */
const ChunkPosition = Schema.Struct({
  at: Schema.String,
  sessionId: Schema.String,
  file: Schema.String,
  start: Schema.Int,
});

export type RowPositionValue = typeof RowPosition.Type;

export type ChunkPositionValue = typeof ChunkPosition.Type;

/** @hime5 watashi-mcp.trait-batch.row-start */
const ROW_START: RowPositionValue = { at: "", id: 0 };

/** @hime5 watashi-mcp.trait-batch.chunk-start */
const CHUNK_START: ChunkPositionValue = { at: "", sessionId: "", file: "", start: -1 };

/** @hime5 watashi-mcp.trait.trait-batch.row-json */
const RowJson = Schema.fromJsonString(RowPosition);

/** @hime5 watashi-mcp.trait.trait-batch.chunk-json */
const ChunkJson = Schema.fromJsonString(ChunkPosition);

export const rowPositionFrom = (stored: Option.Option<string>): RowPositionValue =>
  pipe(
    stored,
    Option.flatMap(Schema.decodeUnknownOption(RowJson)),
    Option.getOrElse(() => ROW_START),
  );

export const chunkPositionFrom = (stored: Option.Option<string>): ChunkPositionValue =>
  pipe(
    stored,
    Option.flatMap(Schema.decodeUnknownOption(ChunkJson)),
    Option.getOrElse(() => CHUNK_START),
  );

export const rowPositionText = (position: RowPositionValue): Effect.Effect<string> =>
  Schema.encodeEffect(RowJson)(position).pipe(Effect.orDie);

export const chunkPositionText = (position: ChunkPositionValue): Effect.Effect<string> =>
  Schema.encodeEffect(ChunkJson)(position).pipe(Effect.orDie);

const sizeOf = (batch: readonly BatchSource[]): number =>
  Num.sumAll(
    pipe(
      batch,
      Arr.map((item) => Str.length(item.source.text)),
    ),
  );

const packStep =
  <Item>(batchOf: (item: Item) => readonly BatchSource[]) =>
  (packed: Packed<Item>, item: Item): Packed<Item> => {
    if (packed.full) {
      return packed;
    }
    const size = packed.size + sizeOf(batchOf(item));
    if (Arr.isReadonlyArrayNonEmpty(packed.items) && size > TRAIT_STEP_CHARACTERS) {
      return { ...packed, full: true };
    }
    return { items: [...packed.items, item], size, full: false };
  };

export const collect = <Item>({
  origin,
  items,
  batchOf,
  positionOf,
}: Packing<Item>): Effect.Effect<Option.Option<Collected>> => {
  const empty: Packed<Item> = { items: [], size: 0, full: false };
  const packed = Arr.reduce(items, empty, packStep(batchOf));
  return Option.match(Arr.last(packed.items), {
    onNone: () => Effect.succeedNone,
    onSome: (last) =>
      positionOf(last).pipe(
        Effect.map((position) =>
          Option.some({
            origin,
            batch: pipe(packed.items, Arr.flatMap(batchOf)),
            position,
          }),
        ),
      ),
  });
};
