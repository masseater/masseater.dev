import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { page } from "vite-plus/test/browser";

import { briefOf } from "./brief.test.support.ts";
import { mount } from "./mount.test.support.ts";

const NOON = 12;
const MIDNIGHT = 0;
const WIDE = { width: 960, height: 600 } as const;
const TALL = { width: 390, height: 700 } as const;

const main = page.getByRole("main");

const drawn = Effect.promise(() => expect.element(main).toHaveAttribute("data-scene", "drawn"));

describe("a mounted base", () => {
  it.live("draws the plaza by day on a wide screen", () =>
    Effect.gen(function* test() {
      yield* mount({ ...WIDE, brief: briefOf(NOON) });
      yield* drawn;
      yield* Effect.promise(() => expect(main).toMatchScreenshot("wide-day"));
    }),
  );

  it.live("draws the plaza by night on a tall screen", () =>
    Effect.gen(function* test() {
      yield* mount({ ...TALL, brief: briefOf(MIDNIGHT) });
      yield* drawn;
      yield* Effect.promise(() => expect(main).toMatchScreenshot("tall-night"));
    }),
  );
});
