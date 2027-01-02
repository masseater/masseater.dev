import { describe, expect, it } from "@effect/vitest";
import { encode, decode } from "cborg";
import { Array as Arr, Effect, Option, String as Str, pipe, Schema } from "effect";
import { beforeEach } from "vite-plus/test";

import { joined } from "./bytes.ts";
import { routed as served } from "./routes.ts";
import { TokenVerifier } from "./token.ts";

const {
  BRANCH_CI_TOKEN,
  CI_TOKEN,
  COMMENT_CI_TOKEN,
  NAMESPACE,
  PRIVATE_CI_TOKEN,
  STORING_EVENTS,
  eventToken,
  flood,
  objectCount,
  objectReadsSpent,
  resetStores,
  verifyToken,
  withStore,
} = taskCache;

/** @hime5 task-cache.routes.test.anonymous */
const anonymous: Option.Option<string> = Option.none();

const routed = (request: Request): Effect.Effect<Response> =>
  withStore(served(request).pipe(Effect.provideService(TokenVerifier, verifyToken)));

/** @hime5 task-cache.routes.test.endpoint */
const ENDPOINT = `https://task-cache.masseater.dev/projects/${NAMESPACE}`;

const blobResponse = (id: string): Effect.Effect<Response> =>
  routed(new Request(`${ENDPOINT}/blob/${id}`));

const blobOf = (id: string): Effect.Effect<Uint8Array> =>
  blobResponse(id).pipe(
    Effect.flatMap((response) => Effect.promise(() => response.arrayBuffer())),
    Effect.map((buffer) => new Uint8Array(buffer)),
  );

/** @hime5 task-cache.routes.test.candidate */
const Candidate = Schema.Struct({
  value: Schema.Uint8Array,
  blob_id: Schema.NullOr(Schema.String),
});

/** @hime5 task-cache.routes.test.candidates */
const Candidates = Schema.Struct({ kind: Schema.String, entries: Schema.Array(Candidate) });

type Found = typeof Candidates.Type;

const headersOf = (caller: Option.Option<string>, contentType: string): Record<string, string> => ({
  "content-type": contentType,
  ...Option.match(caller, {
    onNone: () => ({}),
    onSome: (token) => ({ authorization: `Bearer ${token}` }),
  }),
});

/** @hime5 task-cache.routes.test.encoder */
const encoder = new TextEncoder();

/** @hime5 task-cache.routes.test.task */
const TASK = encoder.encode("task");

const lookup = (key: Uint8Array): Effect.Effect<Response> =>
  routed(
    new Request(`${ENDPOINT}/fetch`, {
      method: "POST",
      headers: headersOf(anonymous, "application/cbor"),
      body: encode({ key, secondary_key: TASK }),
    }),
  );

const decoded = (buffer: ArrayBuffer): unknown => decode(new Uint8Array(buffer));

const candidatesOf = (response: Response): Effect.Effect<Found, Schema.SchemaError> =>
  Effect.promise(() => response.arrayBuffer()).pipe(
    Effect.map(decoded),
    Effect.flatMap(Schema.decodeUnknownEffect(Candidates)),
  );

const found = (key: Uint8Array): Effect.Effect<Found, Schema.SchemaError> =>
  lookup(key).pipe(Effect.flatMap(candidatesOf));

/** @hime5 task-cache.routes.test.stored */
interface Stored {
  readonly key: Uint8Array;
  readonly value: Uint8Array;
  readonly blob: Option.Option<Uint8Array>;
}

/** @hime5 task-cache.routes.test.boundary */
const BOUNDARY = "vp-boundary";

const partHead = (name: string, type: string): Uint8Array =>
  encoder.encode(
    `--${BOUNDARY}\r\nContent-Disposition: form-data; name="${name}"\r\nContent-Type: ${type}\r\n\r\n`,
  );

/** @hime5 task-cache.routes.test.crlf */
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

/** @hime5 task-cache.routes.test.ci */
const ci: Option.Option<string> = Option.some(CI_TOKEN);

const store = storeAs(ci);

/** @hime5 task-cache.routes.test.ok */
const OK = 200;

/** @hime5 task-cache.routes.test.unauthorized */
const UNAUTHORIZED = 401;

/** @hime5 task-cache.routes.test.not-found */
const NOT_FOUND = 404;

/** @hime5 task-cache.routes.test.too-many */
const TOO_MANY = 429;

/** @hime5 task-cache.routes.test.kept-per-key */
const KEPT_PER_KEY = 8;

/** @hime5 task-cache.routes.test.stored-per-key */
const STORED_PER_KEY = 10;

/** @hime5 task-cache.routes.test.large */
const LARGE = 300_000;

/** @hime5 task-cache.routes.test.byte-values */
const BYTE_VALUES = 256;

/** @hime5 task-cache.routes.test.no-objects */
const NO_OBJECTS = 0;

/** @hime5 task-cache.routes.test.expected-reads */
const EXPECTED_READS = 1;

/** @hime5 task-cache.routes.test.shared-objects */
const SHARED_OBJECTS = 1;

/** @hime5 task-cache.routes.test.first-version */
const FIRST_VERSION = 1;

/** @hime5 task-cache.routes.test.no-blob */
const NO_BLOB = "";

/** @hime5 task-cache.routes.test.key */
const KEY = encoder.encode("key");

/** @hime5 task-cache.routes.test.other-key */
const OTHER_KEY = encoder.encode("other key");

/** @hime5 task-cache.routes.test.small */
const SMALL = encoder.encode("v");

/** @hime5 task-cache.routes.test.multipart-like-bytes */
const MULTIPART_LIKE_BYTES = encoder.encode("\u0000ÿ\r\n--\u0080\r\n\r\nÈ");

const patterned = (length: number): Uint8Array =>
  Uint8Array.from({ length }, (_unused, index) => index % BYTE_VALUES);

const blobIdOf = (entries: readonly { readonly blob_id: string | null }[]): string =>
  pipe(
    Arr.head(entries),
    Option.flatMapNullishOr((entry) => entry.blob_id),
    Option.getOrElse(() => NO_BLOB),
  );

const valuesOf = (hit: Found): readonly Uint8Array[] =>
  pipe(
    hit.entries,
    Arr.map((entry) => entry.value),
  );

const statusOf = (response: Response): number => response.status;

/** @hime5 task-cache.routes.test.returns-a-stored-value */
const returnsAStoredValue = Effect.gen(function* returnsAStoredValue() {
  const stored = yield* store({ key: KEY, value: MULTIPART_LIKE_BYTES, blob: Option.none() });

  expect(stored.status).toBe(OK);

  const hit = yield* found(KEY);

  expect(hit.kind).toBe("exact");
  expect(valuesOf(hit)).toStrictEqual([MULTIPART_LIKE_BYTES]);
  expect(blobIdOf(hit.entries)).toBe(NO_BLOB);

  const objectsLeft = yield* objectCount;

  expect(objectsLeft).toBe(NO_OBJECTS);
});

/** @hime5 task-cache.routes.test.source-header */
const SOURCE_HEADER = "x-task-cache-source";

const bytesOf = (response: Response): Effect.Effect<Uint8Array> =>
  Effect.promise(() => response.arrayBuffer()).pipe(Effect.map((buffer) => new Uint8Array(buffer)));

/** @hime5 task-cache.routes.test.answers-a-repeat-from-the-stored-answer */
const answersARepeatFromTheStoredAnswer = Effect.gen(function* answersARepeatFromTheStoredAnswer() {
  yield* store({ key: KEY, value: patterned(LARGE), blob: Option.none() });
  const first = yield* lookup(KEY);
  const second = yield* lookup(KEY);
  const [firstBody, secondBody] = yield* Effect.all([bytesOf(first), bytesOf(second)], {
    concurrency: 1,
  });
  const reads = yield* objectReadsSpent;

  expect(first.headers.get(SOURCE_HEADER)).toBe("computed");
  expect(second.headers.get(SOURCE_HEADER)).toBe("cached");
  expect(reads).toBe(EXPECTED_READS);
  expect(secondBody).toStrictEqual(firstBody);
});

/** @hime5 task-cache.routes.test.answers-again-after-another-version */
const answersAgainAfterAnotherVersion = Effect.gen(function* answersAgainAfterAnotherVersion() {
  yield* store({ key: KEY, value: SMALL, blob: Option.none() });
  yield* lookup(KEY);
  const repeated = yield* lookup(KEY);
  yield* store({ key: KEY, value: MULTIPART_LIKE_BYTES, blob: Option.none() });
  const renewed = yield* lookup(KEY);
  const hit = yield* candidatesOf(renewed);

  expect(repeated.headers.get(SOURCE_HEADER)).toBe("cached");
  expect(renewed.headers.get(SOURCE_HEADER)).toBe("computed");
  expect(valuesOf(hit)).toStrictEqual([MULTIPART_LIKE_BYTES, SMALL]);
});

/** @hime5 task-cache.routes.test.misses-an-unknown-key */
const missesAnUnknownKey = Effect.gen(function* missesAnUnknownKey() {
  yield* store({ key: KEY, value: MULTIPART_LIKE_BYTES, blob: Option.none() });
  const missed = yield* lookup(OTHER_KEY);

  expect(missed.status).toBe(NOT_FOUND);
});

/** @hime5 task-cache.routes.test.hands-back-a-blob */
const handsBackABlob = Effect.gen(function* handsBackABlob() {
  yield* store({ key: KEY, value: SMALL, blob: Option.some(MULTIPART_LIKE_BYTES) });
  const hit = yield* found(KEY);
  const bytes = yield* blobOf(blobIdOf(hit.entries));

  expect(bytes).toStrictEqual(MULTIPART_LIKE_BYTES);
});

/** @hime5 task-cache.routes.test.key-hex */
const KEY_HEX = /[0-9a-f]{64}$/u;

/** @hime5 task-cache.routes.test.key-hex-length */
const KEY_HEX_LENGTH = 64;

/** @hime5 task-cache.routes.test.wrong-key */
const WRONG_KEY = pipe("0", Str.repeat(KEY_HEX_LENGTH));

/** @hime5 task-cache.routes.test.refuses-a-blob-id-without-its-key */
const refusesABlobIdWithoutItsKey = Effect.gen(function* refusesABlobIdWithoutItsKey() {
  yield* store({ key: KEY, value: SMALL, blob: Option.some(MULTIPART_LIKE_BYTES) });
  const hit = yield* found(KEY);
  const id = blobIdOf(hit.entries);

  expect(id).toMatch(KEY_HEX);

  const guessed = yield* blobResponse(Str.replace(KEY_HEX, WRONG_KEY)(id));

  expect(guessed.status).toBe(NOT_FOUND);

  const bare = yield* blobResponse(Str.replace(/-.*$/u, "")(id));

  expect(bare.status).toBe(NOT_FOUND);
});

/** @hime5 task-cache.routes.test.keeps-a-large-value-and-its-blob-apart */
const keepsALargeValueAndItsBlobApart = Effect.gen(function* keepsALargeValueAndItsBlobApart() {
  const value = patterned(LARGE);
  yield* store({ key: KEY, value, blob: Option.some(MULTIPART_LIKE_BYTES) });
  const hit = yield* found(KEY);

  expect(valuesOf(hit)).toStrictEqual([value]);

  const bytes = yield* blobOf(blobIdOf(hit.entries));

  expect(bytes).toStrictEqual(MULTIPART_LIKE_BYTES);

  const objectsLeft = yield* objectCount;

  expect(objectsLeft).toBe(SHARED_OBJECTS);
});

const versioned = (version: number): Uint8Array => encoder.encode(`version ${String(version)}`);

/** @hime5 task-cache.routes.test.lists-the-newest-first */
const listsTheNewestFirst = Effect.gen(function* listsTheNewestFirst() {
  yield* Effect.forEach(
    Arr.range(FIRST_VERSION, STORED_PER_KEY),
    (version) =>
      store({ key: KEY, value: versioned(version), blob: Option.some(MULTIPART_LIKE_BYTES) }),
    { concurrency: 1 },
  );
  const hit = yield* found(KEY);
  const kept = Arr.reverse(
    Arr.range(STORED_PER_KEY - KEPT_PER_KEY + FIRST_VERSION, STORED_PER_KEY),
  );

  expect(valuesOf(hit)).toStrictEqual(pipe(kept, Arr.map(versioned)));

  const objectsLeft = yield* objectCount;

  expect(objectsLeft).toBe(KEPT_PER_KEY);
});

/** @hime5 task-cache.routes.test.refuses-a-store-without-a-main-branch-run */
const refusesAStoreWithoutAMainBranchRun = Effect.gen(
  function* refusesAStoreWithoutAMainBranchRun() {
    const entry = { key: KEY, value: MULTIPART_LIKE_BYTES, blob: Option.none() };
    const callers = [
      anonymous,
      Option.some("forged"),
      Option.some(BRANCH_CI_TOKEN),
      Option.some(COMMENT_CI_TOKEN),
    ];
    const refused = yield* Effect.forEach(callers, (caller) => storeAs(caller)(entry), {
      concurrency: 1,
    });

    expect(pipe(refused, Arr.map(statusOf))).toStrictEqual(
      Arr.replicate(UNAUTHORIZED, callers.length),
    );

    const missed = yield* lookup(KEY);

    expect(missed.status).toBe(NOT_FOUND);
  },
);

/** @hime5 task-cache.routes.test.admits-every-storing-event */
const admitsEveryStoringEvent = Effect.gen(function* admitsEveryStoringEvent() {
  const entry = { key: KEY, value: MULTIPART_LIKE_BYTES, blob: Option.none() };
  const admitted = yield* Effect.forEach(
    STORING_EVENTS,
    (event) => storeAs(Option.some(eventToken(event)))(entry),
    { concurrency: 1 },
  );

  expect(pipe(admitted, Arr.map(statusOf))).toStrictEqual(Arr.replicate(OK, STORING_EVENTS.length));
});

/** @hime5 task-cache.routes.test.hides-a-private-repository */
const hidesAPrivateRepository = Effect.gen(function* hidesAPrivateRepository() {
  const privateRun = Option.some(PRIVATE_CI_TOKEN);
  yield* storeAs(privateRun)({ key: KEY, value: MULTIPART_LIKE_BYTES, blob: Option.none() });
  const hidden = yield* lookup(KEY);

  expect(hidden.status).toBe(NOT_FOUND);

  yield* store({ key: KEY, value: MULTIPART_LIKE_BYTES, blob: Option.none() });
  const open = yield* lookup(KEY);

  expect(open.status).toBe(OK);
});

/** @hime5 task-cache.routes.test.refuses-a-flood */
const refusesAFlood = Effect.gen(function* refusesAFlood() {
  yield* store({ key: KEY, value: MULTIPART_LIKE_BYTES, blob: Option.none() });
  yield* flood;
  const refused = yield* lookup(KEY);

  expect(refused.status).toBe(TOO_MANY);
});

beforeEach(() => Effect.runPromise(resetStores));

describe("task cache", () => {
  it.effect("returns a stored value to a lookup of the same key", () => returnsAStoredValue);

  it.effect("misses a key that was never stored", () => missesAnUnknownKey);

  it.effect("hands back the bytes of a stored blob unchanged", () => handsBackABlob);

  it.effect("refuses a blob id that lacks the key of its entry", () => refusesABlobIdWithoutItsKey);

  it.effect(
    "keeps a large value and its blob apart in one object",
    () => keepsALargeValueAndItsBlobApart,
  );

  it.effect(
    "lists the newest entry first and drops the oldest beyond the limit",
    () => listsTheNewestFirst,
  );

  it.effect(
    "refuses a store from a caller without a storing CI run on the main branch",
    () => refusesAStoreWithoutAMainBranchRun,
  );

  it.effect(
    "admits a store from a scheduled, manual or dispatched run on the main branch",
    () => admitsEveryStoringEvent,
  );

  it.effect(
    "hides a private repository from anonymous readers and opens a public one",
    () => hidesAPrivateRepository,
  );

  it.effect("refuses requests while the rate limiter is over its limit", () => refusesAFlood);
});

describe("task cache answers", () => {
  it.effect(
    "answers a repeated lookup from the stored answer without reading objects",
    () => answersARepeatFromTheStoredAnswer,
  );

  it.effect(
    "answers anew once another version of the key is stored",
    () => answersAgainAfterAnotherVersion,
  );
});
