import {
  Array as Arr,
  Boolean as Bool,
  Option,
  Order,
  Record as Rec,
  String as Str,
  identity,
  pipe,
} from "effect";

/** @hime5 monkey-test.layout-problems.layout-problem */
export type LayoutProblem = Readonly<{
  width: number;
  scheme: string;
  state: string;
  path: string;
  text: string;
}>;

/** @hime5 monkey-test.layout-problems.layout-group */
export type LayoutGroup = Readonly<{
  widths: readonly number[];
  schemes: readonly string[];
  state: string;
  text: string;
  path: string;
  pages: number;
}>;

/** @hime5 monkey-test.layout-problems.shape-digits */
const SHAPE_DIGITS = /\d+/gu;

/** @hime5 monkey-test.layout-problems.path-tail */
const PATH_TAIL = 70;

/** @hime5 monkey-test.layout-problems.one-page */
const ONE_PAGE = 1;

const shapeOf = (text: string): string => pipe(text, Str.replaceAll(SHAPE_DIGITS, "0"));

const keyOf = (problem: LayoutProblem): string => `${problem.state} ${shapeOf(problem.text)}`;

export const tailOf = (path: string): string =>
  Bool.match(Str.length(path) > PATH_TAIL, {
    onTrue: () => `…${Str.takeRight(path, PATH_TAIL)}`,
    onFalse: () => path,
  });

const distinct = <Value extends number | string>(
  members: readonly LayoutProblem[],
  read: (problem: LayoutProblem) => Value,
  order: Order.Order<Value>,
): readonly Value[] => pipe(members, Arr.map(read), Arr.dedupe, Arr.sortWith(identity, order));

const groupOf = (members: readonly LayoutProblem[]): Option.Option<LayoutGroup> =>
  pipe(
    Arr.head(members),
    Option.map((first): LayoutGroup => ({
      widths: distinct(members, ({ width }) => width, Order.Number),
      schemes: distinct(members, ({ scheme }) => scheme, Order.String),
      state: first.state,
      text: first.text,
      path: first.path,
      pages: distinct(members, ({ path }) => path, Order.String).length,
    })),
  );

const orderKey = (group: LayoutGroup): string => `${group.state} ${group.text}`;

export const groupProblems = (problems: readonly LayoutProblem[]): readonly LayoutGroup[] =>
  pipe(
    problems,
    Arr.groupBy(keyOf),
    Rec.values,
    Arr.flatMap((members) => Option.toArray(groupOf(members))),
    Arr.sortWith(orderKey, Order.String),
  );

export const detailOf = (group: LayoutGroup): string => {
  const more = Bool.match(group.pages > ONE_PAGE, {
    onTrue: () => ` (+${String(group.pages - ONE_PAGE)} pages)`,
    onFalse: () => "",
  });
  const widths = pipe(group.widths, Arr.map(String), Arr.join("/"));
  return `${group.state}: ${group.text} at ${widths}px ${Arr.join(group.schemes, "/")}, first on ${tailOf(group.path)}${more}`;
};
