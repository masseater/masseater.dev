import { Effect, Option, Ref } from "effect";
import { expect, test } from "vite-plus/test";

import { SETTLE } from "./batch.ts";
import { START, check, landedNumbers, ready, scenario, shas } from "./land.test.support.ts";
import { pull } from "./pull-request.test.support.ts";

/** @hime5 repositories.land.test.first */
const FIRST = 1;

/** @hime5 repositories.land.test.second */
const SECOND = 2;

test("a single ready pull request is merged directly", () =>
  check(
    Effect.gen(function* single() {
      const { outcome, calls } = yield* scenario({ pulls: [ready(FIRST)] });
      const opened = yield* Ref.get(calls.opened);

      expect(landedNumbers(outcome)).toStrictEqual([FIRST]);
      expect(shas(outcome)).toStrictEqual(["sha-1"]);
      expect(opened).toStrictEqual([]);
    }),
  ));

test("a pull request still being checked holds the batch until the settle time", () =>
  check(
    Effect.gen(function* holds() {
      const waiting = {
        ...pull(SECOND),
        state: "BLOCKED",
        checks: [{ name: "up-to-date", result: "PENDING", at: "2026-11-27T00:10:00Z" }],
      };
      const { outcome, calls } = yield* scenario({ pulls: [ready(FIRST), waiting] });
      const merged = yield* Ref.get(calls.merged);

      expect(landedNumbers(outcome)).toStrictEqual([]);
      expect(Option.getOrThrow(outcome.waitUntil)).toBe(START + SETTLE);
      expect(merged).toStrictEqual([]);
    }),
  ));

test("a blocked pull request on which no required check ran is updated so the current checks run", () =>
  check(
    Effect.gen(function* unchecked() {
      const stale = { ...pull(SECOND), state: "BLOCKED" };
      const { outcome, calls } = yield* scenario({ pulls: [ready(FIRST), stale] });
      const updated = yield* Ref.get(calls.updated);
      const merged = yield* Ref.get(calls.merged);

      expect(updated).toStrictEqual([SECOND]);
      expect(merged).toStrictEqual([]);
      expect(landedNumbers(outcome)).toStrictEqual([]);
    }),
  ));

test("a stacked pull request is retargeted after the one below it lands and lands next", () =>
  check(
    Effect.gen(function* stacked() {
      const below = ready(FIRST);
      const above = { ...ready(SECOND), base: below.branch, state: "BLOCKED", checks: [] };
      const { outcome, calls } = yield* scenario({ pulls: [below, above] });
      const moved = yield* Ref.get(calls.retargeted);

      expect(landedNumbers(outcome)).toStrictEqual([FIRST, SECOND]);
      expect(moved).toStrictEqual([SECOND]);
    }),
  ));

test("a pull request whose version collides with main is updated once and left for its checks", () =>
  check(
    Effect.gen(function* collides() {
      const stale = new Map([[SECOND, "main changed the version of `/libs/y8/`"]]);
      const { outcome, calls } = yield* scenario({ pulls: [ready(FIRST), ready(SECOND)], stale });
      const updated = yield* Ref.get(calls.updated);

      expect(landedNumbers(outcome)).toStrictEqual([FIRST]);
      expect(updated).toStrictEqual([SECOND]);
    }),
  ));

test("a pull request that main moves under after the one before it lands is updated, not merged", () =>
  check(
    Effect.gen(function* movedUnder() {
      const staleOnceMerged = new Map([[SECOND, "main changed the version of `/libs/y8/`"]]);
      const { outcome, calls } = yield* scenario({
        pulls: [ready(FIRST), ready(SECOND)],
        openable: false,
        staleOnceMerged,
      });
      const merged = yield* Ref.get(calls.merged);
      const updated = yield* Ref.get(calls.updated);

      expect(merged).toStrictEqual([FIRST]);
      expect(updated).toStrictEqual([SECOND]);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST]);
    }),
  ));

test("a conflicting pull request is reported once and does not stop the others", () =>
  check(
    Effect.gen(function* reports() {
      const conflicting = { ...pull(SECOND), state: "DIRTY" };
      const { outcome, calls } = yield* scenario({ pulls: [ready(FIRST), conflicting] });
      const reported = yield* Ref.get(calls.reported);

      expect(landedNumbers(outcome)).toStrictEqual([FIRST]);
      expect(reported).toStrictEqual([SECOND]);
    }),
  ));

test("auto-merge that a person turned on is switched off once and a bot's is left alone", () =>
  check(
    Effect.gen(function* autoMerge() {
      const person = { ...ready(FIRST), autoMerge: true };
      const bot = { ...ready(SECOND), autoMerge: true, bot: true };
      const { calls } = yield* scenario({ pulls: [person, bot] });
      const disabled = yield* Ref.get(calls.disabled);

      expect(disabled).toStrictEqual([FIRST]);
    }),
  ));
