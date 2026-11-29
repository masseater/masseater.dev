import { Array as Arr, pipe } from "effect";

export interface Apart<Item> {
  readonly limit: number;
  readonly close: (kept: Item, item: Item) => boolean;
}

export const apart =
  <Item>({ limit, close }: Apart<Item>) =>
  (ranked: readonly Item[]): readonly Item[] => {
    const kept: Item[] = [];
    for (const item of ranked) {
      if (
        kept.length < limit &&
        !pipe(
          kept,
          Arr.some((other) => close(other, item)),
        )
      ) {
        kept.push(item);
      }
    }
    return kept;
  };
