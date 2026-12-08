import { Array, Effect, Option, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { assignVariants, assignedTiles } from "./assign.ts";

/** @hime5 mosaic.assign.test.cells */
const CELLS = 6;

/** @hime5 mosaic.assign.test.variants */
const VARIANTS = 3;

/** @hime5 mosaic.assign.test.seed */
const SEED = 7;

/** @hime5 mosaic.assign.test.poor-fit */
const POOR_FIT = 10_000;

/** @hime5 mosaic.assign.test.best */
const BEST = 0;

/** @hime5 mosaic.assign.test.candidates */
const CANDIDATES = Array.makeBy(CELLS, (cell) =>
  Array.makeBy(VARIANTS, (variant): readonly [number, number] => [
    (cell + variant) % CELLS,
    variant * POOR_FIT,
  ]),
);

/** @hime5 mosaic.assign.test.spare-candidates */
const SPARE_CANDIDATES = Array.makeBy(CELLS, (cell) =>
  Array.makeBy(VARIANTS, (variant): readonly [number, number] => [
    cell * VARIANTS + variant,
    variant * POOR_FIT,
  ]),
);

const thumbnailsOf = (choice: readonly number[]): readonly Option.Option<number>[] =>
  pipe(
    choice,
    Array.map((variant, cell) =>
      pipe(
        Array.get(CANDIDATES, cell),
        Option.flatMap(Array.get(variant)),
        Option.map(([thumbnail]) => thumbnail),
      ),
    ),
  );

const assigned = (): Effect.Effect<readonly number[]> =>
  assignVariants({ candidates: CANDIDATES, seed: SEED });

const distinctThumbnails = (choice: readonly number[]): number =>
  new Set(Array.getSomes(thumbnailsOf(choice))).size;

const sameChoice = ([first, second]: readonly [readonly number[], readonly number[]]): boolean =>
  pipe(
    Array.zip(first, second),
    Array.every(([left, right]) => left === right),
  );

/** @hime5 mosaic.assign.test.distinct */
const distinct = Effect.runPromise(assigned().pipe(Effect.map(distinctThumbnails)));
const allBest = (choice: readonly number[]): boolean =>
  pipe(
    choice,
    Array.every((variant) => variant === BEST),
  );

/** @hime5 mosaic.assign.test.best-fit */
const bestFit = Effect.runPromise(
  assignVariants({ candidates: SPARE_CANDIDATES, seed: SEED }).pipe(Effect.map(allBest)),
);

/** @hime5 mosaic.assign.test.repeatable */
const repeatable = Effect.runPromise(
  Effect.all([assigned(), assigned()], { concurrency: 1 }).pipe(Effect.map(sameChoice)),
);

describe("assignVariants", () => {
  it("uses each thumbnail once", () => expect(distinct).resolves.toBe(CELLS));

  it("sets aside some of the best fits for each seed", () => expect(bestFit).resolves.toBe(false));

  it("returns the same choice for the same seed", () => expect(repeatable).resolves.toBe(true));
});

/** @hime5 mosaic.assign.test.first-variant */
const FIRST_VARIANT = 0;

/** @hime5 mosaic.assign.test.second-variant */
const SECOND_VARIANT = 1;

/** @hime5 mosaic.assign.test.missing-variant */
const MISSING_VARIANT = 2;

describe("assignedTiles", () => {
  it("takes each cell's tile from the variant chosen for it", () => {
    expect(
      assignedTiles({
        choice: [SECOND_VARIANT, FIRST_VARIANT, SECOND_VARIANT],
        lists: [
          ["a0", "b0", "c0"],
          ["a1", "b1", "c1"],
        ],
      }),
    ).toStrictEqual(["a1", "b0", "c1"]);
  });

  it("skips cells whose variant has no tile", () => {
    expect(
      assignedTiles({ choice: [MISSING_VARIANT, FIRST_VARIANT], lists: [["a0", "b0"]] }),
    ).toStrictEqual(["b0"]);
  });
});
