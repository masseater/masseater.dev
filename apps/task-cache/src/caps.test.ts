import { describe, expect, it } from "@effect/vitest";
import { decode, encode } from "cborg";
import { Array as Arr, Effect, Option, String as Str, pipe, Schema } from "effect";
import { TestClock } from "effect/testing";
import { beforeEach } from "vite-plus/test";

import { Limits } from "#/config/index.ts";
import { sweep } from "#/sweep-entries/index.ts";

import { TokenVerifier } from "./admit-caller/index.ts";
import { joined } from "./bytes.ts";
import { routed as served } from "./routes.ts";

const {
  CI_TOKEN,
  NAMESPACE,
  answerCount,
  objectCount,
  objectReadsSpent,
  resetStores,
  verifyToken,
  withStore,
} = taskCache;

const routed = (request: Request): Effect.Effect<Response> =>
  withStore(served(request).pipe(Effect.provideService(TokenVerifier, verifyToken)));

/** @hime5 task-cache.caps.test.endpoint */
const ENDPOINT = `https://task-cache.masseater.dev/projects/${NAMESPACE}`;

const blobResponse = (id: string): Effect.Effect<Response> =>
  routed(new Request(`${ENDPOINT}/blob/${id}`));

/** @hime5 task-cache.caps.test.candidate */
const Candidate = Schema.Struct({
  value: Schema.Uint8Array,
  blob_id: Schema.NullOr(Schema.String),
});

/** @hime5 task-cache.caps.test.candidates */
const Candidates = Schema.Struct({ kind: Schema.String, entries: Schema.Array(Candidate) });

type Found = typeof Candidates.Type;

const decoded = (buffer: ArrayBuffer): unknown => decode(new Uint8Array(buffer));

const candidatesOf = (response: Response): Effect.Effect<Found, Schema.SchemaError> =>
  Effect.promise(() => response.arrayBuffer()).pipe(
    Effect.map(decoded),
    Effect.flatMap(Schema.decodeUnknownEffect(Candidates)),
  );

const headersOf = (caller: Option.Option<string>, contentType: string): Record<string, string> => ({
  "content-type": contentType,
  ...Option.match(caller, {
    onNone: () => ({}),
    onSome: (token) => ({ authorization: `Bearer ${token}` }),
  }),
});

/** @hime5 task-cache.caps.test.anonymous */
const anonymous: Option.Option<string> = Option.none();

/** @hime5 task-cache.caps.test.encoder */
const encoder = new TextEncoder();

/** @hime5 task-cache.caps.test.task */
const TASK = encoder.encode("task");

const lookup = (key: Uint8Array): Effect.Effect<Response> =>
  routed(
    new Request(`${ENDPOINT}/fetch`, {
      method: "POST",
      headers: headersOf(anonymous, "application/cbor"),
      body: encode({ key, secondary_key: TASK }),
    }),
  );

const found = (key: Uint8Array): Effect.Effect<Found, Schema.SchemaError> =>
  lookup(key).pipe(Effect.flatMap(candidatesOf));

/** @hime5 task-cache.caps.test.stored */
interface Stored {
  readonly key: Uint8Array;
  readonly value: Uint8Array;
  readonly blob: Option.Option<Uint8Array>;
}

/** @hime5 task-cache.caps.test.boundary */
const BOUNDARY = "vp-boundary";

const partHead = (name: string, type: string): Uint8Array =>
  encoder.encode(
    `--${BOUNDARY}\r\nContent-Disposition: form-data; name="${name}"\r\nContent-Type: ${type}\r\n\r\n`,
  );

/** @hime5 task-cache.caps.test.crlf */
const CRLF = encoder.encode("\r\n");

const multipartOf = ({ key, value, blob }: Stored): Uint8Array<ArrayBuffer> =>
  joined([
    partHead("metadata", "application/cbor"),
    encode({ key, secondary_key: TASK, value }),
    CRLF,
    ...Option.match(blob, {
      onNone: () => [],
      onSome: (bytes) => [partHead("blob", "application/octet-stream"), bytes, CRLF],
    }),
    encoder.encode(`--${BOUNDARY}--\r\n`),
  ]);

const storeAs =
  (caller: Option.Option<string>) =>
  (stored: Stored): Effect.Effect<Response> =>
    routed(
      new Request(`${ENDPOINT}/store`, {
        method: "POST",
        headers: headersOf(caller, `multipart/form-data; boundary=${BOUNDARY}`),
        body: multipartOf(stored),
      }),
    );

/** @hime5 task-cache.caps.test.ci */
const ci: Option.Option<string> = Option.some(CI_TOKEN);

const store = storeAs(ci);

/** @hime5 task-cache.caps.test.small-limits */
const SMALL_LIMITS = {
  requestBytes: 4096,
  inlineValueBytes: 16,
  responseBytes: 4096,
  entriesPerKey: 8,
  objectBytes: 250,
  inlineBytes: 40,
  retentionDays: 7,
  uploadsPerDay: 6,
  objectReadsPerDay: 4,
  requestsPerDay: 100_000,
  requestsPerMinute: 1200,
};

const withSmallLimits = <Success, Failure, Requirements>(
  effect: Effect.Effect<Success, Failure, Requirements>,
): Effect.Effect<Success, Failure, Requirements> =>
  Effect.provideService(effect, Limits, SMALL_LIMITS);

/** @hime5 task-cache.caps.test.ok */
const OK = 200;

/** @hime5 task-cache.caps.test.not-found */
const NOT_FOUND = 404;

/** @hime5 task-cache.caps.test.too-large */
const TOO_LARGE = 413;

/** @hime5 task-cache.caps.test.too-many */
const TOO_MANY = 429;

/** @hime5 task-cache.caps.test.value-bytes */
const VALUE_BYTES = 100;

/** @hime5 task-cache.caps.test.uploads-allowed */
const UPLOADS_ALLOWED = 6;

/** @hime5 task-cache.caps.test.object-reads-allowed */
const OBJECT_READS_ALLOWED = 4;

/** @hime5 task-cache.caps.test.oversized */
const OVERSIZED = 5000;

/** @hime5 task-cache.caps.test.first-version */
const FIRST_VERSION = 1;

/** @hime5 task-cache.caps.test.key-hex-length */
const KEY_HEX_LENGTH = 64;

/** @hime5 task-cache.caps.test.no-blob */
const NO_BLOB = "";

const blobIdOf = (hit: Found): string =>
  pipe(
    Arr.head(hit.entries),
    Option.flatMapNullishOr((entry) => entry.blob_id),
    Option.getOrElse(() => NO_BLOB),
  );

/** @hime5 task-cache.caps.test.stored-count */
const STORED = 3;

/** @hime5 task-cache.caps.test.kept-objects */
const KEPT_OBJECTS = 2;

/** @hime5 task-cache.caps.test.no-objects */
const NO_OBJECTS = 0;

/** @hime5 task-cache.caps.test.past-retention */
const PAST_RETENTION = "8 days";

const keyOf = (version: number): Uint8Array => new Uint8Array([version]);

const valueOf = (version: number): Uint8Array => new Uint8Array(VALUE_BYTES).fill(version);

const storeVersion = (version: number): Effect.Effect<Response> =>
  store({ key: keyOf(version), value: valueOf(version), blob: Option.none() });

const storeVersions = (count: number): Effect.Effect<readonly Response[]> =>
  Effect.forEach(Arr.range(FIRST_VERSION, count), storeVersion, { concurrency: 1 });

const statusOf = (response: Response): number => response.status;

/** @hime5 task-cache.caps.test.drops-the-oldest-past-the-stored-bytes */
const dropsTheOldestPastTheStoredBytes = Effect.gen(function* dropsTheOldestPastTheStoredBytes() {
  yield* storeVersions(STORED);
  yield* withStore(sweep);
  const oldest = yield* lookup(keyOf(FIRST_VERSION));

  expect(oldest.status).toBe(NOT_FOUND);

  const kept = yield* found(keyOf(STORED));
  const values = pipe(
    kept.entries,
    Arr.map((entry) => entry.value),
  );

  expect(values).toStrictEqual([valueOf(STORED)]);

  const objectsLeft = yield* objectCount;

  expect(objectsLeft).toBe(KEPT_OBJECTS);
});

/** @hime5 task-cache.caps.test.inline-value-bytes */
const INLINE_VALUE_BYTES = 16;

/** @hime5 task-cache.caps.test.inline-versions */
const INLINE_VERSIONS = 4;

/** @hime5 task-cache.caps.test.dropped-inline-versions */
const DROPPED_INLINE_VERSIONS = 2;

const storeInlineVersion = (version: number): Effect.Effect<Response> =>
  store({
    key: keyOf(version),
    value: new Uint8Array(INLINE_VALUE_BYTES).fill(version),
    blob: Option.none(),
  });

/** @hime5 task-cache.caps.test.drops-the-oldest-past-the-inline-bytes */
const dropsTheOldestPastTheInlineBytes = Effect.gen(function* dropsTheOldestPastTheInlineBytes() {
  yield* Effect.forEach(Arr.range(FIRST_VERSION, INLINE_VERSIONS), storeInlineVersion, {
    concurrency: 1,
  });
  yield* withStore(sweep);
  const lookups = yield* Effect.forEach(
    Arr.range(FIRST_VERSION, INLINE_VERSIONS),
    (version) => lookup(keyOf(version)),
    { concurrency: 1 },
  );

  expect(pipe(lookups, Arr.map(statusOf))).toStrictEqual([
    ...Arr.replicate(NOT_FOUND, DROPPED_INLINE_VERSIONS),
    ...Arr.replicate(OK, INLINE_VERSIONS - DROPPED_INLINE_VERSIONS),
  ]);
});

/** @hime5 task-cache.caps.test.drops-entries-past-retention */
const dropsEntriesPastRetention = Effect.gen(function* dropsEntriesPastRetention() {
  yield* storeVersions(FIRST_VERSION);
  yield* TestClock.adjust(PAST_RETENTION);
  yield* withStore(sweep);
  const expired = yield* lookup(keyOf(FIRST_VERSION));

  expect(expired.status).toBe(NOT_FOUND);

  const objectsLeft = yield* objectCount;

  expect(objectsLeft).toBe(NO_OBJECTS);
});

/** @hime5 task-cache.caps.test.refuses-uploads-past-the-daily-cap */
const refusesUploadsPastTheDailyCap = Effect.gen(function* refusesUploadsPastTheDailyCap() {
  const responses = yield* storeVersions(UPLOADS_ALLOWED + FIRST_VERSION);

  expect(pipe(responses, Arr.map(statusOf))).toStrictEqual([
    ...Arr.replicate(OK, UPLOADS_ALLOWED),
    TOO_MANY,
  ]);

  yield* TestClock.adjust("1 day");
  const nextDay = yield* storeVersion(FIRST_VERSION);

  expect(nextDay.status).toBe(OK);
});

/** @hime5 task-cache.caps.test.grants-exactly-the-cap-when-uploads-race */
const grantsExactlyTheCapWhenUploadsRace = Effect.gen(
  function* grantsExactlyTheCapWhenUploadsRace() {
    const responses = yield* Effect.forEach(
      Arr.range(FIRST_VERSION, UPLOADS_ALLOWED + UPLOADS_ALLOWED),
      storeVersion,
      { concurrency: "unbounded" },
    );
    const statuses = pipe(responses, Arr.map(statusOf));

    expect(
      pipe(
        statuses,
        Arr.filter((code) => code === OK),
      ),
    ).toHaveLength(UPLOADS_ALLOWED);
    expect(
      pipe(
        statuses,
        Arr.filter((code) => code === TOO_MANY),
      ),
    ).toHaveLength(UPLOADS_ALLOWED);
  },
);

/** @hime5 task-cache.caps.test.stops-reading-objects-past-the-daily-cap */
const stopsReadingObjectsPastTheDailyCap = Effect.gen(
  function* stopsReadingObjectsPastTheDailyCap() {
    yield* store({
      key: keyOf(FIRST_VERSION),
      value: valueOf(FIRST_VERSION),
      blob: Option.some(valueOf(FIRST_VERSION)),
    });
    yield* Effect.forEach(
      Arr.range(FIRST_VERSION + FIRST_VERSION, OBJECT_READS_ALLOWED + FIRST_VERSION),
      storeVersion,
      { concurrency: 1 },
    );
    const reads = yield* Effect.forEach(
      Arr.range(FIRST_VERSION, OBJECT_READS_ALLOWED + FIRST_VERSION),
      (version) => lookup(keyOf(version)),
      { concurrency: 1 },
    );

    expect(pipe(reads, Arr.map(statusOf))).toStrictEqual([
      ...Arr.replicate(OK, OBJECT_READS_ALLOWED),
      NOT_FOUND,
    ]);

    const hit = yield* Effect.fromOption(Arr.head(reads)).pipe(Effect.flatMap(candidatesOf));
    const blob = yield* blobResponse(blobIdOf(hit));

    expect(blob.status).toBe(NOT_FOUND);
  },
);

/** @hime5 task-cache.caps.test.missing-blob */
const MISSING_BLOB = `999-${pipe("0", Str.repeat(KEY_HEX_LENGTH))}`;

/** @hime5 task-cache.caps.test.inline */
const INLINE = new Uint8Array([FIRST_VERSION]);

/** @hime5 task-cache.caps.test.stored-blob-id */
const storedBlobId = Effect.gen(function* storedBlobId() {
  yield* store({ key: keyOf(FIRST_VERSION), value: INLINE, blob: Option.some(INLINE) });
  const hit = yield* found(keyOf(FIRST_VERSION));
  return blobIdOf(hit);
});

/** @hime5 task-cache.caps.test.charges-nothing-for-a-missing-blob */
const chargesNothingForAMissingBlob = Effect.gen(function* chargesNothingForAMissingBlob() {
  const id = yield* storedBlobId;
  const missing = yield* Effect.forEach(
    Arr.range(FIRST_VERSION, OBJECT_READS_ALLOWED + FIRST_VERSION),
    () => blobResponse(MISSING_BLOB),
    { concurrency: 1 },
  );

  expect(pipe(missing, Arr.map(statusOf), Arr.dedupe)).toStrictEqual([NOT_FOUND]);

  const rows = yield* objectReadsSpent;

  expect(rows).toBe(NO_OBJECTS);

  const blob = yield* blobResponse(id);

  expect(blob.status).toBe(OK);
});

/** @hime5 task-cache.caps.test.stops-recording-reads-past-the-daily-cap */
const stopsRecordingReadsPastTheDailyCap = Effect.gen(
  function* stopsRecordingReadsPastTheDailyCap() {
    const id = yield* storedBlobId;
    const reads = yield* Effect.forEach(
      Arr.range(FIRST_VERSION, OBJECT_READS_ALLOWED + STORED),
      () => blobResponse(id),
      { concurrency: 1 },
    );

    expect(pipe(reads, Arr.map(statusOf))).toStrictEqual([
      ...Arr.replicate(OK, OBJECT_READS_ALLOWED),
      ...Arr.replicate(NOT_FOUND, STORED),
    ]);

    const rows = yield* objectReadsSpent;

    expect(rows).toBe(OBJECT_READS_ALLOWED);
  },
);

/** @hime5 task-cache.caps.test.second-key */
const SECOND_KEY = 2;

/** @hime5 task-cache.caps.test.source-header */
const SOURCE_HEADER = "x-task-cache-source";

/** @hime5 task-cache.caps.test.spends-all-object-reads */
const spendsAllObjectReads = Effect.gen(function* spendsAllObjectReads() {
  yield* store({ key: keyOf(SECOND_KEY), value: INLINE, blob: Option.some(INLINE) });
  const hit = yield* found(keyOf(SECOND_KEY));
  yield* Effect.forEach(
    Arr.range(FIRST_VERSION, OBJECT_READS_ALLOWED),
    () => blobResponse(blobIdOf(hit)),
    { concurrency: 1 },
  );
});

/** @hime5 task-cache.caps.test.keeps-a-limited-answer-out-of-the-stored-answers */
const keepsALimitedAnswerOutOfTheStoredAnswers = Effect.gen(
  function* keepsALimitedAnswerOutOfTheStoredAnswers() {
    yield* store({ key: keyOf(FIRST_VERSION), value: INLINE, blob: Option.none() });
    yield* store({ key: keyOf(FIRST_VERSION), value: valueOf(FIRST_VERSION), blob: Option.none() });
    yield* spendsAllObjectReads;
    const before = yield* answerCount;
    const limited = yield* lookup(keyOf(FIRST_VERSION));
    const hit = yield* candidatesOf(limited);
    const after = yield* answerCount;
    const repeated = yield* lookup(keyOf(FIRST_VERSION));

    expect([
      limited.status,
      hit.entries.length,
      after,
      repeated.headers.get(SOURCE_HEADER),
    ]).toStrictEqual([OK, FIRST_VERSION, before, "computed"]);
  },
);

/** @hime5 task-cache.caps.test.refuses-an-oversized-body */
const refusesAnOversizedBody = Effect.gen(function* refusesAnOversizedBody() {
  const refused = yield* store({
    key: keyOf(FIRST_VERSION),
    value: new Uint8Array(OVERSIZED),
    blob: Option.none(),
  });

  expect(refused.status).toBe(TOO_LARGE);
});

/** @hime5 task-cache.caps.test.requests-allowed */
const REQUESTS_ALLOWED = 32;

/** @hime5 task-cache.caps.test.requests-sent */
const REQUESTS_SENT = 300;

/** @hime5 task-cache.caps.test.ceiling-limits */
const CEILING_LIMITS = { ...SMALL_LIMITS, requestsPerDay: REQUESTS_ALLOWED };

/** @hime5 task-cache.caps.test.refuses-requests-past-the-daily-ceiling */
const refusesRequestsPastTheDailyCeiling = Effect.gen(
  function* refusesRequestsPastTheDailyCeiling() {
    const responses = yield* Effect.forEach(
      Arr.range(FIRST_VERSION, REQUESTS_SENT),
      () => lookup(keyOf(FIRST_VERSION)),
      { concurrency: 1 },
    );
    const refused = pipe(
      responses,
      Arr.map(statusOf),
      Arr.filter((code) => code === TOO_MANY),
    );

    expect(refused).toHaveLength(REQUESTS_SENT - REQUESTS_ALLOWED);

    yield* TestClock.adjust("1 day");
    const nextDay = yield* lookup(keyOf(FIRST_VERSION));

    expect(nextDay.status).toBe(NOT_FOUND);
  },
);

beforeEach(() => Effect.runPromise(resetStores));

describe("task cache caps", () => {
  it.effect("drops the oldest entries once the stored bytes pass the cap", () =>
    withSmallLimits(dropsTheOldestPastTheStoredBytes),
  );

  it.effect("drops the oldest inline values once their bytes pass the cap", () =>
    withSmallLimits(dropsTheOldestPastTheInlineBytes),
  );

  it.effect("drops entries older than the retention period", () =>
    withSmallLimits(dropsEntriesPastRetention),
  );

  it.effect("refuses uploads beyond the daily cap", () =>
    withSmallLimits(refusesUploadsPastTheDailyCap),
  );

  it.effect("grants exactly the daily cap when uploads race", () =>
    withSmallLimits(grantsExactlyTheCapWhenUploadsRace),
  );

  it.effect("stops reading stored objects beyond the daily cap", () =>
    withSmallLimits(stopsReadingObjectsPastTheDailyCap),
  );

  it.effect("charges no object read for a blob that does not exist", () =>
    withSmallLimits(chargesNothingForAMissingBlob),
  );

  it.effect("stops recording object reads once the daily cap is spent", () =>
    withSmallLimits(stopsRecordingReadsPastTheDailyCap),
  );

  it.effect("keeps an answer cut short by the read cap out of the stored answers", () =>
    withSmallLimits(keepsALimitedAnswerOutOfTheStoredAnswers),
  );

  it.effect("refuses a request body over the size limit", () =>
    withSmallLimits(refusesAnOversizedBody),
  );
});

describe("task cache request ceiling", () => {
  it.effect("refuses every request beyond the daily ceiling and counts again the next day", () =>
    Effect.provideService(refusesRequestsPastTheDailyCeiling, Limits, CEILING_LIMITS),
  );
});
