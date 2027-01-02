import { Array as Arr, Effect, Option, pipe } from "effect";

import { answeredBefore, rememberAnswer } from "#/cache-store.ts";
import type { CacheStore } from "#/cache-store.ts";
import { Limits } from "#/config/index.ts";
import { blobIdOf, entriesOf, isInline, newestIds, valueOf } from "#/entry/index.ts";
import type { Entry } from "#/entry/index.ts";
import { CACHED_SOURCE, STATUS, answered, status } from "#/responses.ts";
import { spendObjectReads } from "#/spending/index.ts";
import type { StoreFailed } from "#/store-failed.ts";

import { digestOf } from "./digest.ts";
import { decodeLookup, encodeCandidates } from "./envelope.ts";
import type { Candidate } from "./envelope.ts";

/** @hime5 task-cache.fetch.nothing */
const NOTHING = 0;

/** @hime5 task-cache.fetch.leading-entry-index */
const LEADING_ENTRY_INDEX = 0;

/** @hime5 task-cache.fetch.self */
const SELF = 1;

/** @hime5 task-cache.fetch.id-separator */
const ID_SEPARATOR = "-";

/** @hime5 task-cache.fetch.computed-source */
const COMPUTED_SOURCE = "computed";

const withinBudget =
  (responseBytes: number) =>
  (found: readonly Entry[]): readonly Entry[] => {
    const totals = Arr.scan(found, NOTHING, (bytes, entry) => bytes + entry.valueBytes);
    return pipe(
      Arr.zip(found, Arr.drop(totals, SELF)),
      Arr.takeWhile(([, bytes], index) => index === LEADING_ENTRY_INDEX || bytes <= responseBytes),
      Arr.map(([entry]) => entry),
    );
  };

/** @hime5 task-cache.fetch.readable-entries */
interface Readable {
  readonly usable: readonly Entry[];
  readonly complete: boolean;
}

const readable = Effect.fn(function* readable(found: readonly Entry[]) {
  const inline = pipe(found, Arr.filter(isInline));
  const stored = found.length - inline.length;
  if (stored === NOTHING) {
    return { usable: found, complete: true } satisfies Readable;
  }
  const allowed = yield* spendObjectReads(stored);
  if (allowed) {
    return { usable: found, complete: true } satisfies Readable;
  }
  yield* Effect.logWarning("cache.object_reads_exhausted", { stored });
  return { usable: inline, complete: false } satisfies Readable;
});

const candidateOf = (
  entry: Entry,
): Effect.Effect<Option.Option<Candidate>, StoreFailed, CacheStore> =>
  valueOf(entry).pipe(
    Effect.map(Option.map((value): Candidate => ({ value, blobId: blobIdOf(entry) }))),
  );

/** @hime5 task-cache.fetch.slot */
interface Slot {
  readonly origin: string;
  readonly namespace: string;
  readonly key: string;
  readonly ids: readonly number[];
}

const slotOf = ({ origin, namespace, key, ids }: Slot): string =>
  `${origin}/answers/${namespace}/${key}/${pipe(ids, Arr.map(String), Arr.join(ID_SEPARATOR))}`;

/** @hime5 task-cache.fetch.computed */
interface Computed {
  readonly body: Uint8Array<ArrayBuffer>;
  readonly complete: boolean;
}

const computedFor = Effect.fn(function* computedFor(ids: readonly number[]) {
  const found = yield* entriesOf(ids);
  const { responseBytes } = yield* Limits;
  const { usable, complete } = yield* readable(withinBudget(responseBytes)(found));
  const read = yield* Effect.forEach(usable, candidateOf, { concurrency: "unbounded" });
  const candidates = Arr.getSomes(read);
  if (!Arr.isReadonlyArrayNonEmpty(candidates)) {
    return Option.none<Computed>();
  }
  return Option.some<Computed>({
    body: encodeCandidates(candidates),
    complete: complete && candidates.length === usable.length,
  });
});

const remembered = Effect.fn(function* remembered(
  slot: Slot,
  computed: Computed,
): Effect.fn.Return<Response, never, CacheStore> {
  if (computed.complete) {
    yield* rememberAnswer(slotOf(slot), computed.body);
  }
  return answered(computed.body, COMPUTED_SOURCE);
});

const answerFor = Effect.fn(function* answerFor(slot: Slot) {
  const before = yield* answeredBefore(slotOf(slot));
  if (Option.isSome(before)) {
    return answered(before.value, CACHED_SOURCE);
  }
  const computed = yield* computedFor(slot.ids);
  if (Option.isNone(computed)) {
    return status(STATUS.notFound);
  }
  return yield* remembered(slot, computed.value);
});

export const fetchEntries = Effect.fn(function* fetchEntries(
  namespace: string,
  body: Uint8Array,
  origin: string,
) {
  const lookup = yield* decodeLookup(body);
  const key = yield* digestOf(lookup.key);
  const ids = yield* newestIds(namespace, key);
  if (!Arr.isReadonlyArrayNonEmpty(ids)) {
    return status(STATUS.notFound);
  }
  return yield* answerFor({ origin, namespace, key, ids });
});
