import { expect, it } from "@effect/vitest";
import { Effect, Exit } from "effect";

import { maskedPartsOf, parseSettings } from "./parse-settings.ts";

it.effect("reads every NAME=value and keeps the later equals signs in the value", () =>
  Effect.gen(function* readsSettings() {
    const settings = yield* parseSettings(" DAYS=7  QUERY=a=b\nEMPTY= ");

    expect(settings).toStrictEqual({ DAYS: "7", QUERY: "a=b", EMPTY: "" });
  }),
);

it.effect("reads nothing from an empty text", () =>
  Effect.gen(function* readsNothing() {
    const settings = yield* parseSettings("");

    expect(settings).toStrictEqual({});
  }),
);

it.effect("fails on a word that sets nothing", () =>
  Effect.gen(function* refusesWord() {
    const exit = yield* Effect.exit(parseSettings("DAYS=7 rm"));

    expect(Exit.isFailure(exit)).toBe(true);
  }),
);

it("hides a list as a whole and each of its names", () => {
  expect(maskedPartsOf("one,two")).toStrictEqual(["one,two", "one", "two"]);
});

it("hides a single name once and an empty value not at all", () => {
  expect(maskedPartsOf("one")).toStrictEqual(["one"]);
  expect(maskedPartsOf("")).toStrictEqual([]);
});
