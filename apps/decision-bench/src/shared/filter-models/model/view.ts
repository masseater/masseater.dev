import { Array as Arr, Schema, String as Str, pipe } from "effect";

import { entriesOf, rankedModels } from "#/shared/benchmark/index.ts";
import type { ModelResult, TaskEntry } from "#/shared/benchmark/index.ts";

export const Scope = Schema.Literals(["top", "all"]);

export type ScopeValue = typeof Scope.Type;

export type ModelView = Readonly<{ scope: ScopeValue; query: string }>;

/** @hime5 decision-bench.view.top-count */
export const TOP_COUNT = 10;

/** @hime5 decision-bench.view.first */
const FIRST = 0;

const narrow = <Item>({
  items,
  labelOf,
  view,
}: Readonly<{
  items: readonly Item[];
  labelOf: (item: Item) => string;
  view: ModelView;
}>): readonly Item[] => {
  const needle = Str.toLowerCase(Str.trim(view.query));
  const matches = pipe(
    items,
    Arr.filter((item) => pipe(Str.toLowerCase(labelOf(item)), Str.includes(needle))),
  );
  if (view.scope === "all") {
    return matches;
  }
  return matches.slice(FIRST, TOP_COUNT);
};

export const visibleEntries = ({
  task,
  view,
}: Readonly<{ task: string; view: ModelView }>): readonly TaskEntry[] =>
  narrow({ items: entriesOf(task), labelOf: ({ model }) => model.label, view });

export const visibleModels = (view: ModelView): readonly ModelResult[] =>
  narrow({ items: rankedModels, labelOf: ({ label }) => label, view });
