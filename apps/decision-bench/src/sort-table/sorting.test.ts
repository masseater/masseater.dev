import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { LABEL_ID, Sort, directionOf, nextSort, sortRows } from "./sorting.ts";
import type { SortState, TableColumn } from "./sorting.ts";

/** @hime5 decision-bench.sorting.test.row */
type Row = Readonly<{ name: string; score: number }>;

/** @hime5 decision-bench.sorting.test.score */
const SCORE = "score";

/** @hime5 decision-bench.sorting.test.rows */
const ROWS: readonly Row[] = [
  { name: "b", score: 2 },
  { name: "a", score: 3 },
  { name: "c", score: 1 },
];

/** @hime5 decision-bench.sorting.test.columns */
const COLUMNS: readonly TableColumn<Row>[] = [
  {
    id: SCORE,
    header: verbatim(SCORE),
    sortValue: ({ score }) => score,
    display: ({ score }) => verbatim(String(score)),
  },
];

const labelOf = ({ name }: Row): string => name;

const sortedNames = (sort: SortState): readonly string[] =>
  pipe(
    sortRows({ rows: ROWS, sort, columns: COLUMNS, labelOf }),
    Arr.map(({ name }) => name),
  );

test("a column sorts descending first, then ascending, then back to the original order", () => {
  const first = nextSort({ current: Sort.Unsorted(), column: SCORE });
  const second = nextSort({ current: first, column: SCORE });
  const third = nextSort({ current: second, column: SCORE });

  expect(directionOf({ sort: first, column: SCORE })).toBe("desc");
  expect(directionOf({ sort: second, column: SCORE })).toBe("asc");
  expect(third).toStrictEqual(Sort.Unsorted());
});

test("another column starts descending again", () => {
  const ascending = Sort.Sorted({ column: SCORE, direction: "asc" });
  const sorted = nextSort({ current: ascending, column: LABEL_ID });

  expect(directionOf({ sort: sorted, column: LABEL_ID })).toBe("desc");
  expect(directionOf({ sort: sorted, column: SCORE })).toBe("none");
});

test("rows follow the sort of their column", () => {
  const byScore = Sort.Sorted({ column: SCORE, direction: "desc" });
  const byName = Sort.Sorted({ column: LABEL_ID, direction: "asc" });

  expect(sortedNames(byScore)).toStrictEqual(["a", "b", "c"]);
  expect(sortedNames(byName)).toStrictEqual(["a", "b", "c"]);
  expect(sortedNames(Sort.Unsorted())).toStrictEqual(["b", "a", "c"]);
});
