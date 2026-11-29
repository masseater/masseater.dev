import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { page, userEvent } from "vite-plus/test/browser";

import { briefOf } from "./brief.test.support.ts";
import { mount } from "./mount.test.support.ts";

const NOON = 12;
const MIDNIGHT = 0;
const TIMEOUT_MS = 120_000;
const WIDE = { width: 960, height: 600 } as const;
const TALL = { width: 390, height: 700 } as const;

const main = page.getByRole("main");

const drawn = Effect.promise(() => expect.element(main).toHaveAttribute("data-scene", "drawn"));

describe("a mounted base", () => {
  it.live(
    "draws the plaza by day on a wide screen",
    () =>
      Effect.gen(function* test() {
        yield* mount({ ...WIDE, brief: briefOf(NOON) });
        yield* drawn;
        yield* Effect.promise(() => expect(main).toMatchScreenshot("wide-day"));
      }),
    TIMEOUT_MS,
  );

  it.live(
    "draws the plaza by night on a tall screen",
    () =>
      Effect.gen(function* test() {
        yield* mount({ ...TALL, brief: briefOf(MIDNIGHT) });
        yield* drawn;
        yield* Effect.promise(() => expect(main).toMatchScreenshot("tall-night"));
      }),
    TIMEOUT_MS,
  );

  it.live(
    "highlights the chosen unit and shows where it leads",
    () =>
      Effect.gen(function* test() {
        yield* mount({ ...WIDE, brief: briefOf(NOON) });
        yield* drawn;
        yield* Effect.promise(() => userEvent.keyboard("dd"));
        const name = page.getByRole("heading", { name: "unit 0" });
        yield* Effect.promise(() => expect.element(name).toBeVisible());
        const go = page.getByRole("link", { name: /出撃/u });
        yield* Effect.promise(() => expect.element(go).toHaveAttribute("href", "/projects#0"));
        yield* Effect.promise(() => expect(main).toMatchScreenshot("wide-selected"));
      }),
    TIMEOUT_MS,
  );
});
