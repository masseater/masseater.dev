import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import { BASE_PATH, PAGES } from "./site.ts";

/** @hime5 nikogori.site.test.untyped-inputs */
const UNTYPED_INPUTS = [
  "keydown",
  "keyup",
  "pointerdown",
  "pointermove",
  "pointerup",
  "pointercancel",
  "click",
  "wheel",
  "contextmenu",
  "touchstart",
  "touchmove",
  "touchend",
  "deviceorientation",
  "resize",
] as const;

/** @hime5 nikogori.site.test.timeout-ms */
const TIMEOUT_MS = 20_000;

/** @hime5 nikogori.site.test.settle-ms */
const SETTLE_MS = 300;

/** @hime5 nikogori.site.test.loaded */
type Loaded = Readonly<{ frame: HTMLIFrameElement; view: Window; errors: readonly string[] }>;

const watched = (frame: HTMLIFrameElement): Loaded => {
  const errors: string[] = [];
  const view = Option.getOrThrow(Option.fromNullishOr(frame.contentWindow));
  view.addEventListener("error", (event) => {
    errors.push(event.message);
  });
  view.addEventListener("unhandledrejection", (event) => {
    errors.push(String(event.reason));
  });
  return { frame, view, errors };
};

const loaded = (path: string): Effect.Effect<Loaded> =>
  Effect.callback<Loaded>((resume) => {
    const frame = document.createElement("iframe");
    frame.addEventListener("load", () => {
      resume(Effect.succeed(watched(frame)));
    });
    frame.src = path;
    document.body.append(frame);
  });

const targetsOf = (view: Window): readonly EventTarget[] => [
  view,
  view.document,
  ...view.document.querySelectorAll("canvas, body"),
];

const fireUntyped = (view: Window): void => {
  const targets = targetsOf(view);
  for (const type of UNTYPED_INPUTS) {
    for (const target of targets) {
      target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
    }
  }
};

const pathOf = (page: string): string =>
  pipe(
    Option.liftPredicate(page, Str.isNonEmpty),
    Option.match({ onNone: () => `${BASE_PATH}/`, onSome: (name) => `${BASE_PATH}/${name}/` }),
  );

describe("pages", () => {
  for (const path of pipe(PAGES, Arr.map(pathOf))) {
    it.live(
      `${path} survives input events that carry no event fields`,
      () =>
        Effect.gen(function* survives() {
          const { frame, view, errors } = yield* loaded(path);
          fireUntyped(view);
          yield* Effect.sleep(SETTLE_MS);
          frame.remove();

          expect(errors).toStrictEqual([]);
        }),
      TIMEOUT_MS,
    );
  }
});
