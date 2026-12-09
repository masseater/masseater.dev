import { DateTime, Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";

import type { StoreShape } from "./doc.ts";

/** @hime5 nembrook.api.doc-write.fields-schema */
const FieldsSchema = Schema.Record(Schema.String, Schema.Unknown);

/** @hime5 nembrook.doc-write.place */
const PLACE = { path: Schema.String, id: Schema.String } as const;

/**
 * @stability experimental
 * @hime5 nembrook.api.doc-write.write
 */
export const Write = UiSchema.TaggedEnum({
  Add: { path: Schema.String, prefix: Schema.String, data: FieldsSchema },
  Set: { ...PLACE, data: FieldsSchema },
  Update: { ...PLACE, data: FieldsSchema },
  Remove: PLACE,
});

export type DocWrite = typeof Write.Type;

/** @hime5 nembrook.api.doc-write.written-schema */
export const WrittenSchema = Schema.Struct({ ids: Schema.Array(Schema.String) });

export type Written = typeof WrittenSchema.Type;

const applied = (store: StoreShape): ((write: DocWrite) => Effect.Effect<string>) =>
  Write.match({
    Add: ({ path, prefix, data }) =>
      DateTime.now.pipe(
        Effect.flatMap((now) =>
          store.add({ path, prefix, data: { ...data, created: DateTime.formatIso(now) } }),
        ),
      ),
    Set: (entry) => Effect.as(store.set(entry), entry.id),
    Update: (entry) => Effect.as(store.update(entry), entry.id),
    Remove: (entry) => Effect.as(store.remove(entry), entry.id),
  });

export const applyWrites = ({
  store,
  writes,
}: Readonly<{ store: StoreShape; writes: readonly DocWrite[] }>): Effect.Effect<Written> =>
  Effect.forEach(writes, applied(store), { concurrency: 1 }).pipe(Effect.map((ids) => ({ ids })));
