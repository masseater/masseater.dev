import { Array as Arr, Function as Fn, Option, Predicate, Record as Rec, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/**
 * @stability experimental
 * @hime5 entry-markdown.draw-markdown.jsx-runtime.drawn
 */
export type Drawn = <Msg>(html: Html.H<Msg>) => View.Children<Msg, never>;

/** @stability experimental */
export type Component<Input> = (props: Input) => Drawn;

/**
 * @stability experimental
 * @hime5 entry-markdown.draw-markdown.jsx-runtime.child
 */
export type Child = Drawn | string | number | boolean | null | undefined | readonly Child[];

/**
 * @stability experimental
 * @hime5 entry-markdown.draw-markdown.jsx-runtime.element-props
 */
export type ElementProps = Readonly<Record<string, unknown>> & Readonly<{ children?: Child }>;

/**
 * @stability experimental
 * @hime5 entry-markdown.draw-markdown.jsx-runtime.type
 */
export type Type = string | typeof Fragment | Component<ElementProps>;

/** @hime5 entry-markdown.jsx-runtime.data-first-arity */
const DATA_FIRST_ARITY = 2;

/** @hime5 entry-markdown.jsx-runtime.children */
const CHILDREN = "children";

/** @hime5 entry-markdown.jsx-runtime.style */
const STYLE = "style";

const isChildren = (child: Child): child is readonly Child[] => Arr.isArray(child);

const textOf = (value: unknown): Option.Option<string> => {
  if (Predicate.isString(value) || Predicate.isNumber(value)) {
    return Option.some(String(value));
  }
  if (value === true) {
    return Option.some("");
  }
  return Option.none();
};

const declarationOf = ([property, value]: readonly [string, unknown]): string =>
  `${property}:${String(value)}`;

const styleOf = (style: unknown): Readonly<Record<string, string>> => {
  if (!Predicate.isObject(style)) {
    return {};
  }
  return { style: pipe(Rec.toEntries(style), Arr.map(declarationOf), Arr.join(";")) };
};

const attributesOf = (props: ElementProps): Readonly<Record<string, string>> => ({
  ...pipe(
    props,
    Rec.filter((_value, name) => name !== CHILDREN && name !== STYLE),
    Rec.map(textOf),
    Rec.getSomes,
  ),
  ...styleOf(props[STYLE]),
});

/** @stability experimental */
export const drawChildren =
  <Msg>(html: Html.H<Msg>) =>
  (child: Child): View.Children<Msg, never> => {
    if (Predicate.isFunction(child)) {
      return child(html);
    }
    if (isChildren(child)) {
      return pipe(child, Arr.flatMap(drawChildren(html)));
    }
    return Option.toArray(textOf(child));
  };

/**
 * @hime5 entry-markdown.jsx-runtime.fragment
 * @stability experimental
 */
export const Fragment: unique symbol = Symbol.for("@masseater.dev/entry-markdown/Fragment");

const element =
  (type: Type, props: ElementProps): Drawn =>
  (html) => {
    if (type === Fragment) {
      return drawChildren(html)(props.children);
    }
    if (Predicate.isFunction(type)) {
      return type(props)(html);
    }
    return [
      html
        .el(type)
        .attrs(attributesOf(props))
        .children(...drawChildren(html)(props.children)),
    ];
  };

/** @stability experimental */
export const jsx: {
  (props: ElementProps): (type: Type) => Drawn;
  (type: Type, props: ElementProps): Drawn;
} = Fn.dual(DATA_FIRST_ARITY, element);

/** @stability experimental */
export const jsxs = jsx;

/**
 * @stability experimental
 * @hime5 entry-markdown.draw-markdown.jsx-runtime.markdown-module
 */
export type MarkdownModule = Readonly<{
  default: (props: Readonly<{ components: Readonly<Record<string, Component<never>>> }>) => Drawn;
  tableOfContents?: unknown;
}>;
