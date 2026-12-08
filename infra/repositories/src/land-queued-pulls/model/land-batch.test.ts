import { Effect, Option, Ref } from "effect";
import { expect, test } from "vite-plus/test";

import {
  BATCH_NUMBER,
  PASSED,
  batchOf,
  check,
  landedNumbers,
  ready,
  scenario,
  shas,
} from "./land.test.support.ts";

/** @hime5 repositories.land-batch.test.first */
const FIRST = 1;

/** @hime5 repositories.land-batch.test.second */
const SECOND = 2;

/** @hime5 repositories.land-batch.test.third */
const THIRD = 3;

/** @hime5 repositories.land-batch.test.one */
const ONE = 1;

/** @hime5 repositories.land-batch.test.at */
const AT = "2026-11-27T00:10:00Z";

/** @hime5 repositories.land-batch.test.red */
const RED = [{ name: "up-to-date", result: "FAILURE", at: AT }];

/** @hime5 repositories.land-batch.test.running */
const RUNNING = [{ name: "up-to-date", result: "PENDING", at: AT }];

test("ready pull requests are tested together as one batch before anything lands", () =>
  check(
    Effect.gen(function* opens() {
      const { outcome, calls } = yield* scenario({
        pulls: [ready(THIRD), ready(FIRST), ready(SECOND)],
      });
      const opened = yield* Ref.get(calls.opened);
      const merged = yield* Ref.get(calls.merged);

      expect(opened).toStrictEqual([[FIRST, SECOND, THIRD]]);
      expect(merged).toStrictEqual([]);
      expect(landedNumbers(outcome)).toStrictEqual([]);
    }),
  ));

test("a batch whose check passed moves main once and lands every member", () =>
  check(
    Effect.gen(function* forwards() {
      const members = [ready(FIRST), ready(SECOND)];
      const inFlight = Option.some(batchOf({ members, checks: PASSED }));
      const { outcome, calls } = yield* scenario({ pulls: members, inFlight });
      const forwarded = yield* Ref.get(calls.forwarded);
      const merged = yield* Ref.get(calls.merged);

      expect(forwarded).toStrictEqual([BATCH_NUMBER]);
      expect(merged).toStrictEqual([]);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST, SECOND]);
      expect(shas(outcome)).toStrictEqual(["squash-1", "squash-2"]);
    }),
  ));

test("a batch whose check is still running is left alone", () =>
  check(
    Effect.gen(function* waits() {
      const built = [ready(FIRST), ready(SECOND)];
      const inFlight = Option.some(batchOf({ members: built, checks: RUNNING }));
      const { outcome, calls } = yield* scenario({ pulls: [...built, ready(THIRD)], inFlight });
      const forwarded = yield* Ref.get(calls.forwarded);
      const opened = yield* Ref.get(calls.opened);

      expect(forwarded).toStrictEqual([]);
      expect(opened).toStrictEqual([]);
      expect(landedNumbers(outcome)).toStrictEqual([]);
    }),
  ));

test("a batch whose check failed is dropped and its members land one by one", () =>
  check(
    Effect.gen(function* falls() {
      const members = [ready(FIRST), ready(SECOND)];
      const inFlight = Option.some(batchOf({ members, checks: RED }));
      const { outcome, calls } = yield* scenario({ pulls: members, inFlight });
      const abandoned = yield* Ref.get(calls.abandoned);
      const merged = yield* Ref.get(calls.merged);

      expect(abandoned).toHaveLength(ONE);
      expect(merged).toStrictEqual([FIRST, SECOND]);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST, SECOND]);
    }),
  ));

test("a batch is rebuilt when a member got a new head", () =>
  check(
    Effect.gen(function* rebuilds() {
      const built = [ready(FIRST), ready(SECOND)];
      const inFlight = Option.some(batchOf({ members: built, checks: PASSED }));
      const moved = { ...ready(SECOND), head: "pushed-later" };
      const { calls } = yield* scenario({ pulls: [ready(FIRST), moved], inFlight });
      const abandoned = yield* Ref.get(calls.abandoned);
      const forwarded = yield* Ref.get(calls.forwarded);
      const opened = yield* Ref.get(calls.opened);

      expect(abandoned).toHaveLength(ONE);
      expect(forwarded).toStrictEqual([]);
      expect(opened).toStrictEqual([[FIRST, SECOND]]);
    }),
  ));

test("a batch is rebuilt when main moved before it could be fast-forwarded", () =>
  check(
    Effect.gen(function* retries() {
      const members = [ready(FIRST), ready(SECOND)];
      const inFlight = Option.some(batchOf({ members, checks: PASSED }));
      const { outcome, calls } = yield* scenario({ pulls: members, inFlight, forwardable: false });
      const abandoned = yield* Ref.get(calls.abandoned);
      const opened = yield* Ref.get(calls.opened);

      expect(abandoned).toHaveLength(ONE);
      expect(opened).toStrictEqual([[FIRST, SECOND]]);
      expect(landedNumbers(outcome)).toStrictEqual([]);
    }),
  ));

test("pull requests that cannot be batched are merged one by one", () =>
  check(
    Effect.gen(function* serial() {
      const { outcome } = yield* scenario({
        pulls: [ready(FIRST), ready(SECOND)],
        openable: false,
      });

      expect(landedNumbers(outcome)).toStrictEqual([FIRST, SECOND]);
    }),
  ));
