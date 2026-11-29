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
const BRACKETING_MS = 200;
const SETTLED_MS = 1050;
const WIDE = { width: 960, height: 600 } as const;
const TALL = { width: 390, height: 700 } as const;
const SITE = "https://base.test";

type Card = Readonly<{ name: string; action: RegExp; to: string; href: string }>;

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

const briefed = ({ name, action, to, href }: Card): Effect.Effect<void> =>
  Effect.gen(function* brief() {
    const heading = page.getByRole("heading", { name });
    const go = page.getByRole("link", { name: action });
    yield* Effect.promise(() => expect.element(heading).toBeVisible());
    yield* Effect.promise(() => expect.element(go).toHaveAttribute("href", `${SITE}${href}`));
    yield* Effect.promise(() => expect.element(page.getByText(to)).toBeVisible());
    yield* Effect.promise(() => userEvent.click(page.getByRole("button", { name: /戻る/u })));
    yield* Effect.promise(() => expect.element(heading).not.toBeInTheDocument());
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
});

describe("a chosen unit", () => {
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
        yield* briefed({ name: "unit 0", action: /出撃/u, to: "出撃先", href: "/projects#0" });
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

describe("a chosen facility", () => {
  it.live(
    "brackets the chosen facility and opens its window on a wide screen",
    () =>
      Effect.gen(function* test() {
        const watch = yield* opened({ size: WIDE, hour: NOON });
        yield* press("aaaaaa");
        yield* watch.wind(BRACKETING_MS);
        yield* matches("wide-facility-bracketing");
        yield* watch.wind(SETTLED_MS);
        yield* matches("wide-facility-selected");
        yield* briefed({ name: "Projects", action: /入る/u, to: "行き先", href: "/projects" });
      }),
    TIMEOUT_MS,
  );

  it.live(
    "opens the chosen facility's window across a tall screen",
    () =>
      Effect.gen(function* test() {
        const watch = yield* opened({ size: TALL, hour: MIDNIGHT });
        yield* press("aa");
        yield* watch.wind(BRACKETING_MS + SETTLED_MS);
        yield* matches("tall-facility-selected");
      }),
    TIMEOUT_MS,
  );
});
