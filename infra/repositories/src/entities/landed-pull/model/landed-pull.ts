import { Array as Arr, Effect, Option, Schema, pipe } from "effect";

import { readRow, swapRow } from "#/shared/api/index.ts";
import type { AppStoreEnv } from "#/shared/api/index.ts";

const LandedRow = Schema.Struct({
  number: Schema.Finite,
  title: Schema.String,
  sha: Schema.String,
  at: Schema.Finite,
});

export type LandedPull = typeof LandedRow.Type;

const Landed = LandedRow.pipe(Schema.Array, Schema.fromJsonString);

const decodeLanded = Schema.decodeUnknownEffect(Landed);
const encodeLanded = Schema.encodeEffect(Landed);

const REMEMBERED = 20;

const rowOf = (repositoryId: string): string => `queue_landed:${repositoryId}`;

export type LandedRead = Readonly<{ env: AppStoreEnv; repositoryId: string }>;

export type LandedAppend = LandedRead & Readonly<{ landed: readonly LandedPull[] }>;

export const readLanded = ({
  env,
  repositoryId,
}: LandedRead): Effect.Effect<readonly LandedPull[]> =>
  readRow({ env, name: rowOf(repositoryId) }).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.succeed<readonly LandedPull[]>([]),
        onSome: decodeLanded,
      }),
    ),
    Effect.orElseSucceed((): readonly LandedPull[] => []),
  );

export const appendLanded = ({ env, repositoryId, landed }: LandedAppend): Effect.Effect<void> =>
  Effect.gen(function* append() {
    const name = rowOf(repositoryId);
    const previous = yield* readRow({ env, name });
    const known = yield* readLanded({ env, repositoryId });
    const value = yield* encodeLanded(
      pipe(known, Arr.appendAll(landed), Arr.takeRight(REMEMBERED)),
    );
    const swapped = yield* swapRow({ env, name, expected: previous, value });
    yield* Effect.when(
      Effect.logWarning("queue.landed_not_recorded").pipe(Effect.annotateLogs({ repositoryId })),
      Effect.succeed(!swapped),
    );
  }).pipe(Effect.orDie);
