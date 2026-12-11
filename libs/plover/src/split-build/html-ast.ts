import { Array as Arr, Option, pipe } from "effect";
import { parse, serializeOuter } from "parse5";
import type { DefaultTreeAdapterTypes } from "parse5";

const isElement = (node: DefaultTreeAdapterTypes.Node): node is DefaultTreeAdapterTypes.Element =>
  "tagName" in node;

const collectElements = (
  node: DefaultTreeAdapterTypes.Node,
): readonly DefaultTreeAdapterTypes.Element[] => {
  if ("childNodes" in node) {
    const children = pipe(node.childNodes, Arr.flatMap(collectElements));
    if (isElement(node)) {
      return [node, ...children];
    }
    return children;
  }
  if (isElement(node)) {
    return [node];
  }
  return [];
};

/** @internal */
export const elementsOf = (html: string): readonly DefaultTreeAdapterTypes.Element[] =>
  collectElements(parse(html));

/** @internal */
export const attributeOf = (
  element: DefaultTreeAdapterTypes.Element,
  name: string,
): Option.Option<string> =>
  pipe(
    element.attrs,
    Arr.findFirst((attr) => attr.name === name),
    Option.map((attr) => attr.value),
  );

/** @internal */
export const hasAttribute = (element: DefaultTreeAdapterTypes.Element, name: string): boolean =>
  Option.isSome(attributeOf(element, name));

/** @internal */
export const textContentOf = (node: DefaultTreeAdapterTypes.Node): string => {
  if ("value" in node) {
    return node.value;
  }
  if ("childNodes" in node) {
    return pipe(node.childNodes, Arr.map(textContentOf), Arr.join(""));
  }
  return "";
};

/** @internal */
export const outerHtmlOf = (element: DefaultTreeAdapterTypes.Element): string =>
  serializeOuter(element);
