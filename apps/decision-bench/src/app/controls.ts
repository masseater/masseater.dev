import { Option, pipe } from "effect";

import type { Hover, SeriesControls } from "#/entities/benchmark/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";
import type { PageControls } from "#/widgets/page-shell/index.ts";

import { AppMessage, hiddenOf, sortOf } from "./model.ts";
import type { AppMsg, AppState } from "./model.ts";

const hoverOf =
  (model: AppState) =>
  (chart: string): Hover<AppMsg> => ({
    active: pipe(
      model.hovered,
      Option.filter((hovered) => hovered.chart === chart),
      Option.map(({ key }) => key),
    ),
    onEnter: (key) => AppMessage.HoveredMark({ chart, key }),
    onLeave: AppMessage.LeftMark(),
  });

const seriesOf =
  (model: AppState) =>
  (task: string): SeriesControls<AppMsg> => {
    const chart = `${task}-reliability`;
    return {
      hidden: hiddenOf({ hidden: model.hidden, task }),
      focus: model.focus,
      hover: hoverOf(model)(chart),
      onToggle: (series) => AppMessage.ToggledSeries({ task, model: series }),
      onFocus: (series) => AppMessage.FocusedSeries({ model: series }),
      onPoint: ({ model: series, key }) => AppMessage.HoveredPoint({ chart, key, model: series }),
    };
  };

/** @stability experimental */
export const controlsOf = (model: AppState, route: AppRouteType): PageControls<AppMsg> => ({
  route,
  filter: {
    query: model.query,
    scope: model.scope,
    onQuery: (query) => AppMessage.ChangedQuery({ query }),
    onScope: (scope) => AppMessage.ChangedScope({ scope }),
  },
  sortOf: (table) => sortOf({ sorts: model.sorts, table }),
  onSort: ({ table, column }) => AppMessage.SortedBy({ table, column }),
  hoverOf: hoverOf(model),
  seriesOf: seriesOf(model),
});
