import { Array as Arr, Option, pipe } from "effect";

/** @hime5 utsushimi.dom.props */
export interface Props {
  readonly id?: string;
  readonly className?: string;
  readonly text?: string;
  readonly title?: string;
  readonly style?: string;
  readonly data?: Readonly<Record<string, string>>;
}

/** @hime5 utsushimi.dom.child */
export type Child = Node | string;

export type Kind<Found extends Element> = abstract new () => Found;

/** @hime5 utsushimi.dom.names */
const NAMES = ["id", "className", "title"] as const;

const name = (node: HTMLElement, props: Props): void => {
  for (const key of NAMES) {
    for (const value of Option.toArray(Option.fromNullishOr(props[key]))) {
      node[key] = value;
    }
  }
};

const decorate = (node: HTMLElement, props: Props): void => {
  name(node, props);
  for (const style of Option.toArray(Option.fromNullishOr(props.style))) {
    node.style.cssText = style;
  }
  Object.assign(node.dataset, props.data ?? {});
};

const el = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  props: Props = {},
  children: readonly Child[] = [],
): HTMLElementTagNameMap[Tag] => {
  const node = document.createElement(tag);
  decorate(node, props);
  node.append(...children);
  for (const text of Option.toArray(Option.fromNullishOr(props.text))) {
    node.textContent = text;
  }
  return node;
};

const all = <Found extends Element>(
  root: ParentNode,
  selector: string,
  kind: Kind<Found>,
): readonly Found[] =>
  pipe(
    [...root.querySelectorAll(selector)],
    Arr.filter((node): node is Found => node instanceof kind),
  );

const maybe = <Found extends Element>(
  root: ParentNode,
  selector: string,
  kind: Kind<Found>,
): Option.Option<Found> =>
  pipe(
    Option.fromNullishOr(root.querySelector(selector)),
    Option.filter((node): node is Found => node instanceof kind),
  );

const find = <Found extends Element>(
  root: ParentNode,
  selector: string,
  kind: Kind<Found>,
): Found => Option.getOrThrow(maybe(root, selector, kind));

/** @hime5 utsushimi.dom.dom */
export const Dom = { el, all, find, maybe };
