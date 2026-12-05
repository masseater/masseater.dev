import { Deferred, Duration, Effect, Fiber, Option } from "effect";
import { TestClock } from "effect/testing";
import { expect, test } from "vite-plus/test";

import { memoryStore } from "#/shared/lib/app-store.test.support.ts";

import { LEASE, whileLeased } from "./landing-lease.ts";

const REPOSITORY = "1";
const DONE = "landed";
const HOLDER = 7;
const PAST_LEASE = Duration.millis(LEASE + LEASE);

const check = (effect: Effect.Effect<void>): Promise<void> =>
  effect.pipe(Effect.provide(TestClock.layer()), Effect.runPromise);

type Gate = Readonly<{ started: Deferred.Deferred<boolean>; finish: Deferred.Deferred<boolean> }>;

const heldUntilOpened = ({ started, finish }: Gate): Effect.Effect<string> =>
  Deferred.succeed(started, true).pipe(Effect.andThen(Deferred.await(finish)), Effect.as(DONE));

test("a second landing of the same repository is skipped while the first one holds the lease", () =>
  check(
    Effect.gen(function* overlapping() {
      const leasing = { env: memoryStore().env, repositoryId: REPOSITORY };
      const gate = {
        started: yield* Deferred.make<boolean>(),
        finish: yield* Deferred.make<boolean>(),
      };
      const first = yield* whileLeased(leasing, heldUntilOpened(gate)).pipe(Effect.forkChild);
      yield* Deferred.await(gate.started);
      const second = yield* whileLeased(leasing, Effect.succeed(DONE));
      yield* Deferred.succeed(gate.finish, true);
      const firstResult = yield* Fiber.join(first);

      expect(second).toStrictEqual(Option.none());
      expect(firstResult).toStrictEqual(Option.some(DONE));
    }),
  ));

test("a finished landing hands the lease to the next one", () =>
  check(
    Effect.gen(function* sequential() {
      const { env } = memoryStore();
      const leasing = { env, repositoryId: REPOSITORY };
      yield* whileLeased(leasing, Effect.void);
      const next = yield* whileLeased(leasing, Effect.succeed(DONE));

      expect(next).toStrictEqual(Option.some(DONE));
    }),
  ));

test("a lease left by a landing that never released it expires", () =>
  check(
    Effect.gen(function* abandoned() {
      const { env } = memoryStore({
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
