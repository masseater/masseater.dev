import { Array as Arr, Option, String as Str, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { rankedModels } from "#/entities/benchmark/index.ts";

import { TOP_COUNT, visibleModels } from "./view.ts";

test("top shows only the first models, and all shows every model", () => {
  expect(visibleModels({ scope: "top", query: "" })).toHaveLength(
    Math.min(TOP_COUNT, rankedModels.length),
  );
  expect(visibleModels({ scope: "all", query: "" })).toHaveLength(rankedModels.length);
});

test("the query keeps models whose label contains it, ignoring case and spaces around it", () => {
  const first = Arr.head(rankedModels);
  const query = pipe(
    first,
    Option.map(({ label }) => ` ${Str.toUpperCase(label)} `),
    Option.getOrElse(() => ""),
  );

  expect(visibleModels({ scope: "all", query })).toStrictEqual(
    expect.arrayContaining(Option.toArray(first)),
  );
});
