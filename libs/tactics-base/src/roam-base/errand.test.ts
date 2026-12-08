import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, pipe } from "effect";

import { beatAt } from "./errand.ts";
import type { Assignment, Beat, Duty } from "./errand.ts";

/** @hime5 tactics-base.errand.test.first-salt */
const FIRST_SALT = 1;

/** @hime5 tactics-base.errand.test.salt-count */
const SALT_COUNT = 6;

/** @hime5 tactics-base.errand.test.salt-stride */
const SALT_STRIDE = 3;

/** @hime5 tactics-base.errand.test.salts */
const SALTS = pipe(
  Arr.range(FIRST_SALT, SALT_COUNT),
  Arr.map((salt) => salt * SALT_STRIDE),
);

/** @hime5 tactics-base.errand.test.step */
const STEP = 0.05;

/** @hime5 tactics-base.errand.test.tick */
const TICK = 0.1;

/** @hime5 tactics-base.errand.test.span */
const SPAN = 400;

/** @hime5 tactics-base.errand.test.begin */
const BEGIN = 0;

/** @hime5 tactics-base.errand.test.at-least */
const AT_LEAST = 4;

/** @hime5 tactics-base.errand.test.pair */
const PAIR = 2;

/** @hime5 tactics-base.errand.test.errands */
const ERRANDS: readonly Duty[] = ["hop", "sortie"];

const sampled = (step: number): readonly number[] =>
  pipe(
    Arr.range(BEGIN, Math.round(SPAN / step)),
    Arr.map((index) => index * step),
  );

const beatsOf = (assignment: Assignment, step: number): readonly Beat[] =>
  pipe(
    sampled(step),
    Arr.map((time) => beatAt(assignment, time)),
  );

const kindsOf = (assignment: Assignment): ReadonlySet<string> =>
  new Set(
    pipe(
      beatsOf(assignment, STEP),
      Arr.map(({ errand }) => errand.kind),
    ),
  );

const puffsOf = (assignment: Assignment): readonly string[] =>
  pipe(
    beatsOf(assignment, TICK),
    Arr.flatMap(({ wisps }) => wisps),
    Arr.filter(({ kind }) => kind === "puff"),
    Arr.map(({ at }) => at),
  );

const alternating = (count: number): readonly string[] =>
  pipe(
    Arr.makeBy(count, (index) => index % PAIR),
    Arr.map((turn) => Arr.get(["spare", "pad"], turn)),
    Arr.getSomes,
  );

describe("errands that start from home", () => {
  it("keeps every unit at home while it has no errand", () => {
    for (const salt of SALTS) {
      expect(kindsOf({ duty: "stay", salt })).toStrictEqual(new Set(["home"]));
    }
  });

  it("begins at home so the first frame matches the baseline", () => {
    for (const salt of SALTS) {
      for (const duty of ERRANDS) {
        expect(beatAt({ duty, salt }, BEGIN)).toStrictEqual({
          errand: { kind: "home" },
          wisps: [],
        });
      }
    }
  });

  it("is a pure function of the time", () => {
    expect(beatsOf({ duty: "sortie", salt: 5 }, STEP)).toStrictEqual(
      beatsOf({ duty: "sortie", salt: 5 }, STEP),
    );
  });
});

describe("what a unit does on an errand", () => {
  it("sends a unit with a spare pad out and back", () => {
    for (const salt of SALTS) {
      expect(kindsOf({ duty: "hop", salt })).toStrictEqual(new Set(["home", "hop", "spare"]));
    }
  });

  it("flies a sortie unit out of sight and brings it back", () => {
    for (const salt of SALTS) {
      expect(kindsOf({ duty: "sortie", salt })).toStrictEqual(new Set(["home", "sortie", "gone"]));
    }
  });
});

describe("the puffs an errand raises", () => {
  it("raises one puff on every landing, first on the spare pad and then at home", () => {
    for (const salt of SALTS) {
      const spots = puffsOf({ duty: "hop", salt });

      expect(spots.length).toBeGreaterThanOrEqual(AT_LEAST);
      expect(spots).toStrictEqual(alternating(spots.length));
    }
  });

  it("raises a puff at home when a sortie unit comes back", () => {
    for (const salt of SALTS) {
      const spots = puffsOf({ duty: "sortie", salt });

      expect(spots.length).toBeGreaterThanOrEqual(PAIR);
      expect(new Set(spots)).toStrictEqual(new Set(["pad"]));
    }
  });
});
