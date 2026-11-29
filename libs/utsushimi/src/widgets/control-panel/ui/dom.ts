import { Array as Arr, Option, Record as Rec, pipe } from "effect";

export interface Props {
  readonly id?: string;
  readonly className?: string;
  readonly text?: string;
  readonly title?: string;
  readonly style?: string;
  readonly data?: Readonly<Record<string, string>>;
}

type Child = Node | string;

type Kind<Found extends Element> = abstract new () => Found;

const decorate = (node: HTMLElement, props: Props): void => {
  for (const id of Option.toArray(Option.fromNullishOr(props.id))) {
    node.id = id;
  }
  for (const name of Option.toArray(Option.fromNullishOr(props.className))) {
    node.className = name;
  }
  for (const title of Option.toArray(Option.fromNullishOr(props.title))) {
    node.title = title;
  }
  for (const style of Option.toArray(Option.fromNullishOr(props.style))) {
    node.style.cssText = style;
  }
  for (const [key, value] of Rec.toEntries(props.data ?? {})) {
    node.dataset[key] = value;
  }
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

export const Dom = { el, all, find, maybe };
