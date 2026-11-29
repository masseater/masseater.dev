import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import type { Scope } from "effect";
import { page, userEvent } from "vite-plus/test/browser";

import { briefOf, createWatch, liveBriefOf } from "./brief.test.support.ts";
import type { Watch } from "./brief.test.support.ts";
import { mount } from "./mount.test.support.ts";

const NOON = 12;
const MIDNIGHT = 0;
const TIMEOUT_MS = 120_000;
const OPENED_MS = 1500;
const SLIDING_MS = 150;
const SETTLED_MS = 1050;
const WIDE = { width: 960, height: 600 } as const;
const TALL = { width: 390, height: 700 } as const;
const SITE = "https://base.test";

type Stage = Readonly<{ size: Readonly<{ width: number; height: number }>; hour: number }>;

const main = page.getByRole("main");

const drawn = Effect.promise(() => expect.element(main).toHaveAttribute("data-scene", "drawn"));

const matches = (name: string): Effect.Effect<void> =>
  Effect.promise(() => expect(main).toMatchScreenshot(name));

const press = (keys: string): Effect.Effect<void> => Effect.promise(() => userEvent.keyboard(keys));

const opened = (stand: Stage): Effect.Effect<Watch, never, Scope.Scope> =>
  Effect.gen(function* open() {
    const watch = createWatch();
    yield* mount({ ...stand.size, brief: liveBriefOf(stand.hour, watch) });
    yield* drawn;
    yield* watch.wind(OPENED_MS);
    return watch;
  });

const briefed = Effect.gen(function* brief() {
  const name = page.getByRole("heading", { name: "unit 0" });
  const go = page.getByRole("link", { name: /出撃/u });
  yield* Effect.promise(() => expect.element(name).toBeVisible());
  yield* Effect.promise(() => expect.element(go).toHaveAttribute("href", `${SITE}/projects#0`));
  yield* Effect.promise(() => expect.element(page.getByText("出撃先")).toBeVisible());
  yield* Effect.promise(() => userEvent.click(page.getByRole("button", { name: /戻る/u })));
  yield* Effect.promise(() => expect.element(name).not.toBeInTheDocument());
});

describe("a mounted base", () => {
  it.live(
    "draws the plaza by day on a wide screen",
    () =>
      Effect.gen(function* test() {
        yield* mount({ ...WIDE, brief: briefOf(NOON) });
        yield* drawn;
        yield* matches("wide-day");
      }),
    TIMEOUT_MS,
  );

  it.live(
    "draws the plaza by night on a tall screen",
    () =>
      Effect.gen(function* test() {
        yield* mount({ ...TALL, brief: briefOf(MIDNIGHT) });
        yield* drawn;
        yield* matches("tall-night");
      }),
    TIMEOUT_MS,
  );

  it.live(
    "slides the chosen unit's portrait and panel in on a wide screen",
    () =>
      Effect.gen(function* test() {
        const watch = yield* opened({ size: WIDE, hour: NOON });
        yield* press("dd");
        yield* watch.wind(SLIDING_MS);
        yield* matches("wide-unit-sliding");
        yield* watch.wind(SETTLED_MS);
        yield* matches("wide-unit-selected");
        yield* briefed;
      }),
    TIMEOUT_MS,
  );

  it.live(
    "raises the chosen unit's panel from the bottom on a tall screen",
    () =>
      Effect.gen(function* test() {
        const watch = yield* opened({ size: TALL, hour: MIDNIGHT });
        yield* press("dd");
        yield* watch.wind(SLIDING_MS + SETTLED_MS);
        yield* matches("tall-unit-selected");
      }),
    TIMEOUT_MS,
  );
});
