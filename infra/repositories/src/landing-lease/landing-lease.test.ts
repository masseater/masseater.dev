import { Deferred, Duration, Effect, Fiber, Option } from "effect";
import { TestClock } from "effect/testing";
import { expect, test } from "vite-plus/test";

import { LEASE, whileLeased } from "./landing-lease.ts";

/** @hime5 repositories.landing-lease.test.repository */
const REPOSITORY = "1";

/** @hime5 repositories.landing-lease.test.done */
const DONE = "landed";

/** @hime5 repositories.landing-lease.test.holder */
const HOLDER = 7;

/** @hime5 repositories.landing-lease.test.past-lease */
const PAST_LEASE = Duration.millis(LEASE + LEASE);

const check = (effect: Effect.Effect<void>): Promise<void> =>
  effect.pipe(Effect.provide(TestClock.layer()), Effect.runPromise);

/** @hime5 repositories.landing-lease.test.gate */
type Gate = Readonly<{ started: Deferred.Deferred<boolean>; finish: Deferred.Deferred<boolean> }>;

const heldUntilOpened = ({ started, finish }: Gate): Effect.Effect<string> =>
  Deferred.succeed(started, true).pipe(Effect.andThen(Deferred.await(finish)), Effect.as(DONE));

test("a second landing of the same repository is skipped while the first one still works, even past the lease", ({
  appStore,
}) =>
  check(
    Effect.gen(function* overlapping() {
      const leasing = { env: appStore().env, repositoryId: REPOSITORY };
      const gate = {
        started: yield* Deferred.make<boolean>(),
        finish: yield* Deferred.make<boolean>(),
      };
      const first = yield* whileLeased(leasing, heldUntilOpened(gate)).pipe(Effect.forkChild);
      yield* Deferred.await(gate.started);
      yield* TestClock.adjust(PAST_LEASE);
      const second = yield* whileLeased(leasing, Effect.succeed(DONE));
      yield* Deferred.succeed(gate.finish, true);
      const firstResult = yield* Fiber.join(first);

      expect(second).toStrictEqual(Option.none());
      expect(firstResult).toStrictEqual(Option.some(DONE));
    }),
  ));

test("a finished landing hands the lease to the next one", ({ appStore }) =>
  check(
    Effect.gen(function* sequential() {
      const { env } = appStore();
      const leasing = { env, repositoryId: REPOSITORY };
      yield* whileLeased(leasing, Effect.void);
      const next = yield* whileLeased(leasing, Effect.succeed(DONE));

      expect(next).toStrictEqual(Option.some(DONE));
    }),
  ));

test("a lease left by a landing that never released it expires", ({ appStore }) =>
  check(
    Effect.gen(function* abandoned() {
      const { env } = appStore({
        [`queue_lease:${REPOSITORY}`]: `{"until":${String(LEASE)},"holder":${String(HOLDER)}}`,
      });
      const leasing = { env, repositoryId: REPOSITORY };
      const blocked = yield* whileLeased(leasing, Effect.succeed(DONE));
      yield* TestClock.adjust(PAST_LEASE);
      const taken = yield* whileLeased(leasing, Effect.succeed(DONE));

      expect(blocked).toStrictEqual(Option.none());
      expect(taken).toStrictEqual(Option.some(DONE));
    }),
  ));
