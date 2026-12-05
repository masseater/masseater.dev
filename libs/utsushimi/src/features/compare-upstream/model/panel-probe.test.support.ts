import { Array as Arr, Duration, Effect, Option, Order, String as Str, pipe } from "effect";
import type { Cause } from "effect";

import { openPage } from "#/features/compare-upstream/lib/capture.test.support.ts";
import type { CaptureError } from "#/features/compare-upstream/model/capture-error.test.support.ts";

const HALF_PIXEL = 2;
const POLL_MS = 25;
const POLL = Duration.millis(POLL_MS);
const TRIES = 400;
const SPACES = /\s+/gu;
const FIRST = 0;
const NODES = "#ui, #ui *, #showui, #cam";
const MESSAGE = "obsmsg";

export type Pair = readonly [string, string];

export interface PanelShot {
  readonly nodes: readonly string[];
  readonly message: string;
  readonly body: readonly string[];
  readonly storage: readonly Pair[];
  readonly obs: readonly Pair[];
}

export type Step = (doc: Document) => void;

const round = (value: number): number => Math.round(value * HALF_PIXEL) / HALF_PIXEL;

const ownText = (node: Element): string =>
  pipe(
    [...node.childNodes],
    Arr.filter((child) => child.nodeType === Node.TEXT_NODE),
    Arr.map((child) => child.textContent ?? ""),
    Arr.join(""),
    Str.replaceAll(SPACES, " "),
    Str.trim,
  );

const valueOf = (node: Element): string => {
  if (node instanceof HTMLInputElement) {
    return `${node.type}:${node.value}:${String(node.checked)}`;
  }
  if (node instanceof HTMLSelectElement || node instanceof HTMLTextAreaElement) {
    return node.value;
  }
  return "";
};

const dataOf = (node: Element): string =>
  pipe(
    [...node.attributes],
    Arr.filter((attribute) => Str.startsWith("data-")(attribute.name)),
    Arr.map((attribute) => `${attribute.name}=${attribute.value}`),
    Arr.join(","),
  );

const boxOf = (node: Element): string => {
  const rect = node.getBoundingClientRect();
  return pipe(
    [rect.x, rect.y, rect.width, rect.height],
    Arr.map((value) => String(round(value))),
    Arr.join(","),
  );
};

const describeIn =
  (view: Window) =>
  (node: Element): string =>
    pipe(
      [
        node.tagName,
        node.id,
        node.className,
        node.getAttribute("title") ?? "",
        dataOf(node),
        ownText(node),
        valueOf(node),
        String(node instanceof HTMLElement && node.hidden),
        view.getComputedStyle(node).display,
        boxOf(node),
      ],
      Arr.join(" | "),
    );

const nodesOf = (view: Window): readonly string[] =>
  pipe(
    [...view.document.querySelectorAll(NODES)],
    Arr.filter((node) => node.id !== MESSAGE),
    Arr.map(describeIn(view)),
  );

const messageOf = (view: Window): string =>
  pipe(
    Option.fromNullishOr(view.document.querySelector(`#${MESSAGE}`)),
    Option.map(ownText),
    Option.getOrElse(() => ""),
  );

const byKey = Order.mapInput(Order.String, (pair: Pair) => pair[FIRST]);

const storageOf = (view: Window): readonly Pair[] =>
  pipe(
    Arr.makeBy(view.localStorage.length, (index) => view.localStorage.key(index)),
    Arr.flatMap(Arr.fromNullishOr),
    Arr.map((key): Pair => [key, view.localStorage.getItem(key) ?? ""]),
    Arr.sortBy(byKey),
  );

const obsOf = (view: Window): readonly Pair[] =>
  pipe(
    Option.fromNullishOr(view.document.querySelector<HTMLInputElement>("#obsbox")),
    Option.map((box): readonly Pair[] => [...new URL(box.value).searchParams.entries()]),
    Option.getOrElse((): readonly Pair[] => []),
  );

const bodyOf = (view: Window): readonly string[] =>
  pipe(
    Str.split(view.document.body.className, " "),
    Arr.filter(Str.isNonEmpty),
    Arr.sortBy(Order.String),
  );

const listed = (view: Window): Effect.Effect<boolean> =>
  Effect.sync(() =>
    pipe(
      Option.fromNullishOr(view.document.querySelector<HTMLSelectElement>("#modelsel")),
      Option.exists((select) => select.hidden === false),
    ),
  );

const waitListed = (view: Window): Effect.Effect<boolean> =>
  POLL.pipe(
    Effect.sleep,
    Effect.andThen(listed(view)),
    Effect.repeat({
      until: (shown) => shown,
      times: TRIES,
    }),
  );

const shoot = (
  url: string,
  steps: readonly Step[],
): Effect.Effect<PanelShot, CaptureError | Cause.NoSuchElementError | Cause.TimeoutError> =>
  Effect.scoped(
    Effect.gen(function* shooting() {
      localStorage.clear();
      const view = yield* openPage(url);
      yield* waitListed(view);
      for (const step of steps) {
        step(view.document);
      }
      return {
        nodes: nodesOf(view),
        message: messageOf(view),
        body: bodyOf(view),
        storage: storageOf(view),
        obs: obsOf(view),
      };
    }),
  );

const click =
  (selector: string, index: number): Step =>
  (doc) => {
    for (const found of Arr.fromNullishOr(
      doc.querySelectorAll<HTMLElement>(selector).item(index),
    )) {
      found.click();
    }
  };

const slide =
  (selector: string, value: number): Step =>
  (doc) => {
    for (const input of Arr.fromNullishOr(doc.querySelector<HTMLInputElement>(selector))) {
      input.value = String(value);
      input.dispatchEvent(new Event("input"));
      input.dispatchEvent(new Event("change"));
    }
  };

export const Steps = { click, slide };

export const Panels = { shoot };
