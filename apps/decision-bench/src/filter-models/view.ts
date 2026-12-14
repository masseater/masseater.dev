import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Schema, String as Str, pipe } from "effect";

import { entriesOf, rankedModels, summary } from "#/benchmark/index.ts";
import type { ModelResult, TaskEntry } from "#/benchmark/index.ts";
import { messages } from "#/config/index.ts";

/** @hime5 decision-bench.view.scope */
export const Scope = Schema.Enum({ top: "top", all: "all" } as const);

export type ScopeValue = typeof Scope.Type;

/** @hime5 decision-bench.view.model-view */
export type ModelView = Readonly<{ scope: ScopeValue; query: string }>;

/** @hime5 decision-bench.view.top-count */
export const TOP_COUNT = 10;

/** @stability experimental */
export const scopes = (): readonly Readonly<{ value: ScopeValue; text: LocalizedText }>[] => [
  { value: Scope.enums.top, text: messages.text("topModels", { count: TOP_COUNT }) },
  { value: Scope.enums.all, text: messages.text("allModels", { count: summary.models.length }) },
];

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
  if (view.scope === Scope.enums.all) {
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
