import { Clock, Duration, Effect, Option, Random, Ref, Schema } from "effect";

import { readRow, swapRow, takeRow } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";

/** @hime5 repositories.landing-lease.lease */
export const LEASE = Duration.toMillis(Duration.fromInputUnsafe("5 minutes"));

/** @hime5 repositories.landing-lease.renewals-per-lease */
const RENEWALS_PER_LEASE = 2;

/** @hime5 repositories.landing-lease.renewal */
const RENEWAL = Duration.millis(LEASE / RENEWALS_PER_LEASE);

/** @hime5 repositories.landing-lease.landing-lease.lease */
const Lease = Schema.Struct({ until: Schema.Finite, holder: Schema.Finite }).pipe(
  Schema.fromJsonString,
);

const decodeLease = Schema.decodeOption(Lease);

const encodeLease = Schema.encodeEffect(Lease);

const rowOf = (repositoryId: string): string => `queue_lease:${repositoryId}`;

/** @hime5 repositories.landing-lease.leasing */
type Leasing = Readonly<{ env: AppStoreEnv; repositoryId: string }>;

/** @hime5 repositories.landing-lease.held */
type Held = Readonly<{ holder: number; stored: Ref.Ref<string> }>;

const isLive = (stored: string, now: number): boolean =>
  Option.exists(decodeLease(stored), (lease) => lease.until > now);

const leaseFrom = (holder: number): Effect.Effect<string> =>
  Clock.currentTimeMillis.pipe(
    Effect.flatMap((now) => encodeLease({ until: now + LEASE, holder })),
    Effect.orDie,
  );

/** @hime5 repositories.landing-lease.taking */
type Taking = Readonly<{ env: AppStoreEnv; name: string; previous: Option.Option<string> }>;

const taken = ({ env, name, previous }: Taking): Effect.Effect<Option.Option<Held>> =>
  Effect.gen(function* takeLease() {
    const holder = yield* Random.nextInt;
    const value = yield* leaseFrom(holder);
    const swapped = yield* swapRow({ env, name, expected: previous, value });
    if (!swapped) {
      return Option.none<Held>();
    }
    return Option.some({ holder, stored: yield* Ref.make(value) });
  });

const acquire = ({ env, repositoryId }: Leasing): Effect.Effect<Option.Option<Held>> =>
  Effect.gen(function* acquireLease() {
    const name = rowOf(repositoryId);
    const now = yield* Clock.currentTimeMillis;
    const previous = yield* readRow({ env, name });
    if (Option.exists(previous, (stored) => isLive(stored, now))) {
      return Option.none<Held>();
    }
    return yield* taken({ env, name, previous });
  });

const renewed = ({ env, repositoryId }: Leasing, held: Held): Effect.Effect<boolean> =>
  Effect.gen(function* renewLease() {
    const expected = yield* Ref.get(held.stored);
    const value = yield* leaseFrom(held.holder);
    const swapped = yield* swapRow({
      env,
      name: rowOf(repositoryId),
      expected: Option.some(expected),
      value,
    });
    if (swapped) {
      yield* Ref.set(held.stored, value);
    }
    return swapped;
  });

const lost = <Value>(leasing: Leasing, held: Held): Effect.Effect<Option.Option<Value>> =>
  Effect.sleep(RENEWAL).pipe(
    Effect.andThen(renewed(leasing, held)),
    Effect.repeat({ while: (kept) => kept }),
    Effect.as(Option.none<Value>()),
  );

const release = ({ env, repositoryId }: Leasing, held: Option.Option<Held>): Effect.Effect<void> =>
  Option.match(held, {
    onNone: () => Effect.void,
    onSome: ({ stored }) =>
      Ref.get(stored).pipe(
        Effect.flatMap((expected) => takeRow({ env, name: rowOf(repositoryId), expected })),
        Effect.asVoid,
      ),
  });

export const whileLeased = <Value, Failure>(
  leasing: Readonly<{ env: AppStoreEnv; repositoryId: string }>,
  work: Effect.Effect<Value, Failure>,
): Effect.Effect<Option.Option<Value>, Failure> =>
  Effect.acquireUseRelease(
    acquire(leasing),
    Option.match({
      onNone: () => Effect.succeedNone,
      onSome: (held) => work.pipe(Effect.asSome, Effect.raceFirst(lost<Value>(leasing, held))),
    }),
    (held) => release(leasing, held),
  );
