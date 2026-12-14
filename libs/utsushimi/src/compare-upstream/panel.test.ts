import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, String as Str, pipe, Duration, Option, Order, Schema } from "effect";
import type { Cause, Scope } from "effect";

import { MODEL_NAMES } from "#/config/index.ts";

import { VIEW_SIZE } from "./view-size.ts";

const taggedError = Schema.TaggedError;

class CaptureError extends taggedError<CaptureError, { readonly brand: unique symbol }>()(
  "CaptureError",
  {
    url: Schema.String,
    reason: Schema.String,
  },
) {}

const mount = (): Effect.Effect<HTMLIFrameElement, never, Scope.Scope> =>
  Effect.acquireRelease(
    Effect.sync(() => {
      const frame = document.createElement("iframe");
      frame.style.cssText = `position:fixed;left:0;top:0;border:0;width:${VIEW_SIZE}px;height:${VIEW_SIZE}px`;
      document.body.append(frame);
      return frame;
    }),
    (frame) =>
      Effect.sync(() => {
        frame.remove();
      }),
  );

const loaded = (frame: HTMLIFrameElement): Effect.Effect<Event> =>
  Effect.callback((resume) => {
    frame.addEventListener(
      "load",
      (event) => {
        resume(Effect.succeed(event));
      },
      { once: true },
    );
  });

/** @hime5 utsushimi.panel.test.state */
interface State {
  readonly ready: boolean;
  readonly failed: Option.Option<string>;
}

/** @hime5 utsushimi.panel.test.harness */
const Harness = Schema.Struct({
  __ready: Schema.optional(Schema.Boolean),
  __failed: Schema.optional(Schema.String),
});

/** @hime5 utsushimi.panel.test.not-ready */
const NOT_READY: State = { ready: false, failed: Option.none() };

const stateOf = (view: Window): State =>
  Option.match(Schema.decodeUnknownOption(Harness)(view), {
    onNone: () => NOT_READY,
    onSome: ({ __ready: ready, __failed: failed }) => ({
      ready: ready === true,
      failed: Option.fromNullishOr(failed),
    }),
  });

/** @hime5 utsushimi.panel.test.poll-ms */
const POLL_MS = 25;

/** @hime5 utsushimi.panel.test.poll */
const POLL = Duration.millis(POLL_MS);

const waitReady = (view: Window, url: string): Effect.Effect<void, CaptureError> =>
  Effect.suspend(() => {
    const state = stateOf(view);
    if (Option.isSome(state.failed)) {
      return Effect.fail(CaptureError.make({ url, reason: state.failed.value }));
    }
    if (state.ready) {
      return Effect.void;
    }
    return POLL.pipe(Effect.sleep, Effect.andThen(waitReady(view, url)));
  });

/** @hime5 utsushimi.panel.test.timeout-seconds */
const TIMEOUT_SECONDS = 60;

/** @hime5 utsushimi.panel.test.timeout */
const TIMEOUT = Duration.seconds(TIMEOUT_SECONDS);

const nextFrame = (view: Window): Effect.Effect<number> =>
  Effect.callback((resume) => {
    view.requestAnimationFrame((time) => {
      resume(Effect.succeed(time));
    });
  });

/** @hime5 utsushimi.panel.test.settle-frames */
const SETTLE_FRAMES = 2;

const settle = (view: Window): Effect.Effect<number> =>
  Effect.repeat(nextFrame(view), { times: SETTLE_FRAMES });

const openPage = Effect.fn("openPage")(function* openPage(url: string) {
  const frame = yield* mount();
  const done = loaded(frame);
  frame.src = url;
  yield* done;
  const view = yield* Effect.fromNullishOr(frame.contentWindow);
  yield* pipe(waitReady(view, url), Effect.timeout(TIMEOUT));
  yield* settle(view);
  return view;
});

/** @hime5 utsushimi.panel.test.step */
type Step = (doc: Document) => void;

/** @hime5 utsushimi.panel.test.pair */
type Pair = readonly [string, string];

/** @hime5 utsushimi.panel.test.panel-shot */
interface PanelShot {
  readonly nodes: readonly string[];
  readonly message: string;
  readonly body: readonly string[];
  readonly storage: readonly Pair[];
  readonly obs: readonly Pair[];
}

const listed = (view: Window): Effect.Effect<boolean> =>
  Effect.sync(() =>
    pipe(
      Option.fromNullishOr(view.document.querySelector<HTMLSelectElement>("#modelsel")),
      Option.exists((select) => select.hidden === false),
    ),
  );

/** @hime5 utsushimi.panel.test.tries */
const TRIES = 400;

const waitListed = (view: Window): Effect.Effect<boolean> =>
  POLL.pipe(
    Effect.sleep,
    Effect.andThen(listed(view)),
    Effect.repeat({
      until: (shown) => shown,
      times: TRIES,
    }),
  );

/** @hime5 utsushimi.panel.test.nodes */
const NODES = "#ui, #ui *, #showui, #cam";

/** @hime5 utsushimi.panel.test.message */
const MESSAGE = "obsmsg";

const dataOf = (node: Element): string =>
  pipe(
    [...node.attributes],
    Arr.filter((attribute) => Str.startsWith("data-")(attribute.name)),
    Arr.map((attribute) => `${attribute.name}=${attribute.value}`),
    Arr.join(","),
  );

/** @hime5 utsushimi.panel.test.spaces */
const SPACES = /\s+/gu;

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

/** @hime5 utsushimi.panel.test.half-pixel */
const HALF_PIXEL = 2;

const round = (value: number): number => Math.round(value * HALF_PIXEL) / HALF_PIXEL;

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

const bodyOf = (view: Window): readonly string[] =>
  pipe(
    Str.split(view.document.body.className, " "),
    Arr.filter(Str.isNonEmpty),
    Arr.sortBy(Order.String),
  );

/** @hime5 utsushimi.panel.test.first */
const FIRST = 0;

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

/** @hime5 utsushimi.panel.test.panels */
const Panels = { shoot };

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

/** @hime5 utsushimi.panel.test.steps */
const Steps = { click, slide };

/** @hime5 utsushimi.panel.test.timeout-ms */
const TIMEOUT_MS = 120_000;

/** @hime5 utsushimi.panel.test.all-open */
const ALL_OPEN = "open=prefs,author,manual,tune,physics,eye,export";

/** @hime5 utsushimi.panel.test.port */
const PORT = "/src/compare-upstream/port.test.html";

/** @hime5 utsushimi.panel.test.server-window */
const SERVER_WINDOW = "起動した黒い窓（サーバー）は、開いたままにします。";

/** @hime5 utsushimi.panel.test.third */
const THIRD = 2;

/** @hime5 utsushimi.panel.test.limit */
const LIMIT = 30;

/** @hime5 utsushimi.panel.test.open */
const OPEN = 1.3;

/** @hime5 utsushimi.panel.test.taste */
const TASTE = 1.5;

/** @hime5 utsushimi.panel.test.tune */
const TUNE = 0.9;

/** @hime5 utsushimi.panel.test.scenario */
interface Scenario {
  readonly id: string;
  readonly query: string;
  readonly steps: readonly Step[];
  readonly touched: boolean;
}

/** @hime5 utsushimi.panel.test.scenarios */
const SCENARIOS: readonly Scenario[] = [
  { id: "closed", query: "sim=2", steps: [], touched: false },
  { id: "open", query: `exp=通常&${ALL_OPEN}`, steps: [], touched: false },
  {
    id: "touched",
    query: `sim=2&${ALL_OPEN}`,
    steps: [
      Steps.click('#presets button[data-i="2"]', FIRST),
      Steps.slide("#p_limits input[type=range]", LIMIT),
      Steps.click("#dirs button", THIRD),
      Steps.click("#vowelrow button", FIRST),
      Steps.slide("#vowels input[type=range]", OPEN),
      Steps.slide("#physuserbox input[type=range]", TASTE),
      Steps.slide("#tune input[type=range]", TUNE),
      Steps.click("#exprs .favs button", THIRD),
      Steps.click("#exprtoggle", FIRST),
      Steps.click('#bgs button[data-bg="green"]', FIRST),
      Steps.click("#hair", FIRST),
      Steps.click('.sec[data-sec="eye"] > .sechead', FIRST),
      Steps.click("#obsurl", FIRST),
    ],
    touched: true,
  },
];

/** @hime5 utsushimi.panel.test.cases */
const CASES = pipe(
  MODEL_NAMES,
  Arr.flatMap((model) =>
    pipe(
      SCENARIOS,
      Arr.map((scenario) => ({ model, scenario })),
    ),
  ),
);

describe("the control panel against upstream", () => {
  it.live.each(CASES)(
    "shows the $scenario.id panel for $model like upstream",
    ({ model, scenario }) =>
      Effect.gen(function* compare() {
        const query = `model=${model}&${scenario.query}`;
        const upstream = yield* Panels.shoot(`/upstream/index.html?${query}`, scenario.steps);
        const port = yield* Panels.shoot(`${PORT}?${query}&assets=/upstream/`, scenario.steps);

        expect(port.nodes).toStrictEqual(upstream.nodes);
        expect(port.message).toBe(pipe(upstream.message, Str.replace(SERVER_WINDOW, "")));
        expect(port.body).toStrictEqual(upstream.body);
        expect(port.storage).toStrictEqual(upstream.storage);
        expect(port.obs).toStrictEqual(upstream.obs);
        expect(Arr.isReadonlyArrayNonEmpty(upstream.storage)).toBe(scenario.touched);
        expect(Arr.isReadonlyArrayNonEmpty(upstream.obs)).toBe(scenario.touched);
      }),
    TIMEOUT_MS,
  );
});
