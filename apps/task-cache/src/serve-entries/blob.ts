import { Effect, Option, pipe } from "effect";

import { blobIdOf, blobOf, entryOf } from "#/entry/index.ts";
import type { BlobRef } from "#/entry/index.ts";
import { STATUS, status, stream } from "#/responses.ts";
import { spendObjectReads } from "#/spending/index.ts";

/** @hime5 task-cache.blob.once */
const ONCE = 1;

export const readBlob = Effect.fn(function* readBlob(namespace: string, ref: BlobRef) {
  const found = yield* entryOf(namespace, ref);
  const entry = pipe(
    found,
    Option.filter((candidate) => Option.isSome(blobIdOf(candidate))),
  );
  if (Option.isNone(entry)) {
    return status(STATUS.notFound);
  }
  const affordable = yield* spendObjectReads(ONCE);
  if (!affordable) {
    yield* Effect.logWarning("cache.object_reads_exhausted", { stored: ONCE });
    return status(STATUS.notFound);
  }
  const blob = yield* blobOf(entry.value);
  return Option.match(blob, {
    onNone: () => status(STATUS.notFound),
    onSome: (stored) => stream(stored.length)(stored.body),
  });
});
