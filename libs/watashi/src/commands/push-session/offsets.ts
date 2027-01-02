import type { FileQuery } from "@masseater.dev/watashi-protocol";
import { localStore } from "@r_masseater/node-repo/local-state";
import { Effect, Option, Schema } from "effect";
import { KeyValueStore } from "effect/persistence";
import type { SqlError } from "effect/sql";

type FileParams = typeof FileQuery.Type;

/**
 * @hime5 watashi.offsets.saved
 * @internal
 */
export type Saved = Readonly<{ home: string; key: FileParams }>;

/**
 * @hime5 watashi.offsets.offset-error
 * @internal
 */
export type OffsetError = KeyValueStore.KeyValueStoreError | Schema.SchemaError | SqlError.SqlError;

/** @hime5 watashi.offsets.offsets */
const OFFSETS = "offsets";

/** @hime5 watashi.offsets.offset */
const Offset = Schema.Int;

const keyOf = ({ kind, session, file }: FileParams): string => `${kind}\0${session}\0${file}`;

const inOffsets = <Value, Failure>(
  home: string,
  use: (store: KeyValueStore.SchemaStore<typeof Offset>) => Effect.Effect<Value, Failure>,
): Effect.Effect<Value, Failure | SqlError.SqlError> =>
  KeyValueStore.KeyValueStore.pipe(
    Effect.flatMap((store) => use(KeyValueStore.toSchemaStore(store, Offset))),
    Effect.provide([localStore({ in: home, name: OFFSETS })]),
  );

/** @internal */
export const savedOffset = (saved: Saved): Effect.Effect<Option.Option<number>> =>
  inOffsets(saved.home, (store) => store.get(keyOf(saved.key))).pipe(
    Effect.tapError((failure) => Effect.logWarning("offsets.unreadable", failure)),
    Effect.orElseSucceed(() => Option.none()),
  );

/** @internal */
export const saveOffset = (
  saved: Saved & Readonly<{ offset: number }>,
): Effect.Effect<void, OffsetError> =>
  inOffsets(saved.home, (store) => store.set(keyOf(saved.key), saved.offset));
