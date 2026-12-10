import { Array as Arr, Number as Num, Order, pipe } from "effect";

/** @hime5 nembrook.spread.none */
const NONE = 0;

/** @hime5 nembrook.spread.one */
const ONE = 1;

/** @hime5 nembrook.spread.repeat-cost */
const REPEAT_COST = 0.45;

/** @hime5 nembrook.explore-songs.spread.scored */
export interface Scored {
  readonly score: number;
}

/** @hime5 nembrook.explore-songs.spread.seen */
type Seen = ReadonlyMap<string, number>;

interface Progress<Item> {
  readonly placed: readonly Item[];
  readonly rest: readonly Item[];
  readonly seen: Seen;
}

const repeats = (seen: Seen, windows: readonly string[]): number =>
  pipe(
    windows,
    Arr.map((window) => seen.get(window) ?? NONE),
    Num.sumAll,
  );

const noted = (seen: Seen, windows: readonly string[]): Seen => {
  const next = new Map(seen);
  for (const window of windows) {
    next.set(window, (next.get(window) ?? NONE) + ONE);
  }
  return next;
};

const advance =
  <Item extends Scored>(windows: (item: Item) => readonly string[]) =>
  ({ placed, rest, seen }: Progress<Item>): Progress<Item> =>
    pipe(
      rest,
      Arr.match({
        onEmpty: () => ({ placed, rest, seen }),
        onNonEmpty: (left) => {
          const value = (item: Item): number =>
            item.score - REPEAT_COST * repeats(seen, windows(item));
          const next = pipe(left, Arr.max(Order.mapInput(Order.Number, value)));
          return {
            placed: [...placed, next],
            rest: pipe(
              left,
              Arr.filter((item) => item !== next),
            ),
            seen: noted(seen, windows(next)),
          };
        },
      }),
    );

export const spread =
  <Item extends Scored>(windows: (item: Item) => readonly string[]) =>
  (ranked: readonly Item[]): readonly Item[] => {
    const step = advance(windows);
    let progress: Progress<Item> = { placed: [], rest: ranked, seen: new Map() };
    while (progress.rest.length > NONE) {
      progress = step(progress);
    }
    return progress.placed;
  };
