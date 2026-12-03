import { expect, test } from "vite-plus/test";

import { Sort } from "#/features/sort-table/index.ts";

import { hiddenOf, sortOf, sortedBy, toggledSeries } from "./model.ts";

test("a table that was never sorted keeps its original order", () => {
  expect(sortOf({ sorts: {}, table: "index" })).toStrictEqual(Sort.Unsorted());
});

test("sorting one table leaves the other tables as they were", () => {
  const sorts = sortedBy({ sorts: {}, table: "index", column: "cost" });

  expect(sortOf({ sorts, table: "index" })).toStrictEqual(
    Sort.Sorted({ column: "cost", direction: "desc" }),
  );
  expect(sortOf({ sorts, table: "english" })).toStrictEqual(Sort.Unsorted());
});

test("toggling a series twice shows it again, per task", () => {
  const once = toggledSeries({ hidden: {}, task: "rules", model: "a" });

  expect(hiddenOf({ hidden: once, task: "rules" })).toStrictEqual(["a"]);
  expect(hiddenOf({ hidden: once, task: "nli" })).toStrictEqual([]);

  const twice = toggledSeries({ hidden: once, task: "rules", model: "a" });

  expect(hiddenOf({ hidden: twice, task: "rules" })).toStrictEqual([]);
});
