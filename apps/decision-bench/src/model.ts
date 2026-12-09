import { Array as Arr, Option, Record as Rec, Schema, pipe } from "effect";
import { UiSchema } from "effect/ui";

import { Scope } from "#/filter-models/index.ts";
import { Sort, SortTables, nextSort } from "#/sort-table/index.ts";
import type { SortState } from "#/sort-table/index.ts";

/** @hime5 decision-bench.model.hovered */
const Hovered = Schema.Struct({ chart: Schema.String, key: Schema.String });

/** @hime5 decision-bench.model.hidden-series */
const HiddenSeries = Schema.Record(Schema.String, Schema.Array(Schema.String));

/**
 * @hime5 decision-bench.model.app-model
 * @stability experimental
 */
export const AppModel = Schema.Struct({
  query: Schema.String,
  scope: Scope,
  sorts: SortTables,
  hidden: HiddenSeries,
  focus: Schema.Option(Schema.String),
  hovered: Schema.Option(Hovered),
});

/** @stability experimental */
export type AppState = typeof AppModel.Type;

/** @stability experimental */
export const initialState = (): AppState => ({
  query: "",
  scope: Scope.enums.top,
  sorts: {},
  hidden: {},
  focus: Option.none(),
  hovered: Option.none(),
});

/**
 * @hime5 decision-bench.model.app-message
 * @stability experimental
 */
export const AppMessage = UiSchema.TaggedEnum({
  ChangedQuery: { query: Schema.String },
  ChangedScope: { scope: Scope },
  SortedBy: { table: Schema.String, column: Schema.String },
  ToggledSeries: { task: Schema.String, model: Schema.String },
  FocusedSeries: { model: Schema.String },
  HoveredMark: { chart: Schema.String, key: Schema.String },
  HoveredPoint: { chart: Schema.String, key: Schema.String, model: Schema.String },
  LeftMark: {},
});

/** @stability experimental */
export type AppMsg = typeof AppMessage.Type;

/** @hime5 decision-bench.model.nothing-hidden */
const NOTHING_HIDDEN: readonly string[] = [];

/** @stability experimental */
export const sortOf = ({
  sorts,
  table,
}: Readonly<{ sorts: AppState["sorts"]; table: string }>): SortState =>
  Option.getOrElse(Rec.get(sorts, table), () => Sort.Unsorted());

export const hiddenOf = ({
  hidden,
  task,
}: Readonly<{ hidden: AppState["hidden"]; task: string }>): readonly string[] =>
  Option.getOrElse(Rec.get(hidden, task), () => NOTHING_HIDDEN);

/** @stability experimental */
export const sortedBy = ({
  sorts,
  table,
  column,
}: Readonly<{ sorts: AppState["sorts"]; table: string; column: string }>): AppState["sorts"] =>
  Rec.set(sorts, table, nextSort({ current: sortOf({ sorts, table }), column }));

const toggled = ({
  hidden,
  model,
}: Readonly<{ hidden: readonly string[]; model: string }>): readonly string[] => {
  if (Arr.contains(hidden, model)) {
    return pipe(
      hidden,
      Arr.filter((item) => item !== model),
    );
  }
  return Arr.append(hidden, model);
};

export const toggledSeries = ({
  hidden,
  task,
  model,
}: Readonly<{ hidden: AppState["hidden"]; task: string; model: string }>): AppState["hidden"] =>
  Rec.set(hidden, task, toggled({ hidden: hiddenOf({ hidden, task }), model }));
