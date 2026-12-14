import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Order, Schema, pipe } from "effect";
import { UiSchema } from "effect/ui";

/** @hime5 decision-bench.sorting.direction */
export const SORT_DIRECTION = {
  asc: "asc",
  desc: "desc",
  none: "none",
} as const;

export type SortDirection = (typeof SORT_DIRECTION)[keyof typeof SORT_DIRECTION];

/** @stability experimental */
export type TableColumn<Row> = Readonly<{
  id: string;
  header: LocalizedText;
  sortValue: (row: Row) => number;
  display: (row: Row) => LocalizedText;
}>;

/** @hime5 decision-bench.sorting.label-id */
export const LABEL_ID = "label";

/**
 * @hime5 decision-bench.sorting.sort
 * @stability experimental
 */
export const Sort = UiSchema.TaggedEnum({
  Unsorted: {},
  Sorted: {
    column: Schema.String,
    direction: Schema.Literals([SORT_DIRECTION.asc, SORT_DIRECTION.desc]),
  },
});

export type SortState = typeof Sort.Type;

/**
 * @hime5 decision-bench.sorting.sort-tables
 * @stability experimental
 */
export const SortTables = Schema.Record(Schema.String, Sort);

export const nextSort = ({
  current,
  column,
}: Readonly<{ current: SortState; column: string }>): SortState =>
  Sort.match(current, {
    Unsorted: () => Sort.Sorted({ column, direction: SORT_DIRECTION.desc }),
    Sorted: (sorted) => {
      if (sorted.column !== column) {
        return Sort.Sorted({ column, direction: SORT_DIRECTION.desc });
      }
      if (sorted.direction === SORT_DIRECTION.desc) {
        return Sort.Sorted({ column, direction: SORT_DIRECTION.asc });
      }
      return Sort.Unsorted();
    },
  });

export const directionOf = ({
  sort,
  column,
}: Readonly<{ sort: SortState; column: string }>): SortDirection =>
  Sort.match(sort, {
    Unsorted: (): SortDirection => SORT_DIRECTION.none,
    Sorted: (sorted): SortDirection => {
      if (sorted.column !== column) {
        return SORT_DIRECTION.none;
      }
      return sorted.direction;
    },
  });

const orderOf = <Row>({
  column,
  columns,
  labelOf,
}: Readonly<{
  column: string;
  columns: readonly TableColumn<Row>[];
  labelOf: (row: Row) => string;
}>): Order.Order<Row> => {
  if (column === LABEL_ID) {
    return Order.mapInput(Order.String, labelOf);
  }
  return Order.combineAll(
    pipe(
      columns,
      Arr.filter(({ id }) => id === column),
      Arr.map(({ sortValue }) => Order.mapInput(Order.Number, sortValue)),
    ),
  );
};

/** @stability experimental */
export const sortRows = <Row>({
  rows,
  sort,
  columns,
  labelOf,
}: Readonly<{
  rows: readonly Row[];
  sort: SortState;
  columns: readonly TableColumn<Row>[];
  labelOf: (row: Row) => string;
}>): readonly Row[] =>
  Sort.match(sort, {
    Unsorted: () => rows,
    Sorted: ({ column, direction }) => {
      const order = orderOf({ column, columns, labelOf });
      if (direction === SORT_DIRECTION.asc) {
        return Arr.sort(rows, order);
      }
      return Arr.sort(rows, Order.flip(order));
    },
  });
