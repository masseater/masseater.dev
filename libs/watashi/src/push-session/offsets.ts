import type { FileQuery } from "@masseater.dev/watashi-protocol";
import { inSqliteStore } from "@r_masseater/node-repo/sqlite-store";
import { Effect, Option, Path, Schema } from "effect";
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

/** @hime5 watashi.offsets.file */
const OFFSETS_FILE = "offsets.db";

/** @hime5 watashi.offsets.offset */
const Offset = Schema.Int;

const keyOf = ({ kind, session, file }: FileParams): string => `${kind}\0${session}\0${file}`;

const inOffsets = <Value, Failure>(
  home: string,
  use: (store: KeyValueStore.SchemaStore<typeof Offset>) => Effect.Effect<Value, Failure>,
): Effect.Effect<Value, Failure | SqlError.SqlError, Path.Path> =>
  Effect.service(Path.Path).pipe(
    Effect.flatMap((path) =>
      inSqliteStore({ file: path.join(home, OFFSETS_FILE) }, (store) =>
        use(KeyValueStore.toSchemaStore(store, Offset)),
      ),
    ),
  );

/** @internal */
export const savedOffset = (saved: Saved): Effect.Effect<Option.Option<number>, never, Path.Path> =>
  inOffsets(saved.home, (store) => store.get(keyOf(saved.key))).pipe(
    Effect.orElseSucceed(() => Option.none()),
  );

/** @internal */
export const saveOffset = (
  saved: Saved & Readonly<{ offset: number }>,
): Effect.Effect<void, OffsetError, Path.Path> =>
  inOffsets(saved.home, (store) => store.set(keyOf(saved.key), saved.offset));
