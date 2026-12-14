import { Array as Arr, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { physicalIn } from "./logical-css.ts";

test("physical directions are found with their logical replacement", () => {
  const found = physicalIn(
    "app.css",
    ".a{margin-left:1px;padding-right:2px;left:0;text-align:right;float:left;border-top-left-radius:1px}",
  );

  expect(
    pipe(
      found,
      Arr.map(({ instead }) => instead),
    ),
  ).toStrictEqual([
    "margin-inline-start",
    "padding-inline-end",
    "inset-inline-start",
    "text-align: end",
    "float: start",
    "border-start-start-radius",
  ]);
});

test("logical properties and centered text pass", () => {
  expect(
    physicalIn(
      "app.css",
      ".a{margin-inline-start:1px;inset-inline-end:0;text-align:center;margin:0 auto}",
    ),
  ).toStrictEqual([]);
});
