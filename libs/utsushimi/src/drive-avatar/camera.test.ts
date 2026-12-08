import { describe, expect, it } from "@effect/vitest";
import { Option, Record as Rec, pipe } from "effect";

import FIXTURES from "./camera-fixtures.json" with { type: "json" };
import { Camera } from "./camera.ts";

/** @hime5 utsushimi.camera.test.digits */
const DIGITS = 9;

describe("the camera mapping", () => {
  it.each(FIXTURES)("matches upstream $name", (fixture) => {
    const targets = Camera.targetsOf(
      { shapes: fixture.shapes, matrix: fixture.matrix },
      { mirror: fixture.mirror, micOn: fixture.micOn },
    );
    const { mouthOpen, ...rest } = targets;
    const expected: Readonly<Record<string, number>> = fixture.expected;
    for (const [key, value] of Rec.toEntries(rest)) {
      expect(value, key).toBeCloseTo(Rec.get(expected, key).pipe(Option.getOrThrow), DIGITS);
    }

    expect(Option.getOrUndefined(mouthOpen)).toStrictEqual(
      pipe(Rec.get(expected, "mouthOpen"), Option.getOrUndefined),
    );
  });
});
