import type { Hover, SeriesControls } from "#/benchmark/index.ts";
import type { AppRouteType } from "#/config/index.ts";
import type { FilterControls } from "#/filter-models/index.ts";
import type { SortState } from "#/sort-table/index.ts";

/** @hime5 decision-bench.controls.sort-request */
export type SortRequest = Readonly<{ table: string; column: string }>;

/** @stability experimental */
export type PageControls<Msg> = Readonly<{
  route: AppRouteType;
  filter: FilterControls<Msg>;
  sortOf: (table: string) => SortState;
  onSort: (request: SortRequest) => Msg;
  hoverOf: (chart: string) => Hover<Msg>;
  seriesOf: (task: string) => SeriesControls<Msg>;
}>;

/** @stability experimental */
export const sortingOf = <Msg>({
  controls,
  id,
}: Readonly<{ controls: PageControls<Msg>; id: string }>): Readonly<{
  id: string;
  sort: SortState;
  onSort: (column: string) => Msg;
}> => ({
  id,
  sort: controls.sortOf(id),
  onSort: (column) => controls.onSort({ table: id, column }),
});
