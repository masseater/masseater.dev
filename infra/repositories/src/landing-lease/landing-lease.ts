import { Clock, Duration, Effect, Option, Random, Schema } from "effect";

import { readRow, swapRow, takeRow } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";

/** @hime5 repositories.landing-lease.lease */
export const LEASE = Duration.toMillis(Duration.fromInputUnsafe("5 minutes"));

/** @hime5 repositories.landing-lease.landing-lease.lease */
const Lease = Schema.Struct({ until: Schema.Finite, holder: Schema.Finite }).pipe(
  Schema.fromJsonString,
);

const decodeLease = Schema.decodeOption(Lease);

const encodeLease = Schema.encodeEffect(Lease);

const rowOf = (repositoryId: string): string => `queue_lease:${repositoryId}`;

/** @hime5 repositories.landing-lease.leasing */
type Leasing = Readonly<{ env: AppStoreEnv; repositoryId: string }>;

const isLive = (stored: string, now: number): boolean =>
  Option.exists(decodeLease(stored), (lease) => lease.until > now);

const acquire = ({ env, repositoryId }: Leasing): Effect.Effect<Option.Option<string>> =>
  Effect.gen(function* acquireLease() {
    const name = rowOf(repositoryId);
    const now = yield* Clock.currentTimeMillis;
    const previous = yield* readRow({ env, name });
    if (Option.exists(previous, (stored) => isLive(stored, now))) {
      return Option.none<string>();
    }
    const holder = yield* Random.nextInt;
    const value = yield* encodeLease({ until: now + LEASE, holder }).pipe(Effect.orDie);
    const swapped = yield* swapRow({ env, name, expected: previous, value });
    return Option.liftPredicate(value, () => swapped);
  });

const release = (
  { env, repositoryId }: Leasing,
  held: Option.Option<string>,
): Effect.Effect<void> =>
  Option.match(held, {
    onNone: () => Effect.void,
    onSome: (expected) => takeRow({ env, name: rowOf(repositoryId), expected }).pipe(Effect.asVoid),
  });

export const whileLeased = <Value, Failure>(
  leasing: Readonly<{ env: AppStoreEnv; repositoryId: string }>,
  work: Effect.Effect<Value, Failure>,
): Effect.Effect<Option.Option<Value>, Failure> =>
  Effect.acquireUseRelease(
    acquire(leasing),
    Option.match({
      onNone: () => Effect.succeedNone,
      onSome: () => work.pipe(Effect.asSome),
    }),
    (held) => release(leasing, held),
  );
