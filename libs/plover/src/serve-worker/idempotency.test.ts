import { Array as Arr, Clock, Duration, Effect, MutableRef } from "effect";
import { HttpServerRequest, HttpServerResponse } from "effect/http";
import { TestClock } from "effect/testing";
import { assert, asyncProperty, boolean, integer, nat, scheduler } from "fast-check";
import type { Scheduler } from "fast-check";
import { afterEach, expect, test } from "vite-plus/test";

import { idempotent } from "./idempotency.ts";

/** @hime5 plover.idempotency.test.runs */
const RUNS = 200;

/** @hime5 plover.idempotency.test.most-callers */
const MOST_CALLERS = 4;

/** @hime5 plover.idempotency.test.ok */
const OK = 200;

/** @hime5 plover.idempotency.test.server-error */
const SERVER_ERROR = 500;

/** @hime5 plover.idempotency.test.past-keep */
const PAST_KEEP = Duration.minutes(11);

/** @hime5 plover.idempotency.test.digest */
const digest = crypto.subtle.digest.bind(crypto.subtle);

afterEach(() => {
  Reflect.deleteProperty(globalThis, "caches");
  Reflect.set(crypto.subtle, "digest", digest);
});

const scheduledCaches = (s: Scheduler): void => {
  const stored = new Map<string, string>();
  const cache = {
    match: (url: string): Promise<Response | undefined> =>
      s
        .schedule(Promise.resolve(stored.get(url)))
        .then((text) => (text === undefined ? undefined : new Response(text))),
    put: (url: string, response: Response): Promise<void> =>
      response.text().then((text) => {
        stored.set(url, text);
      }),
  };
  Reflect.set(globalThis, "caches", { open: () => Promise.resolve(cache) });
};

const scheduledDigest = (s: Scheduler): void => {
  Reflect.set(crypto.subtle, "digest", (algorithm: string, data: BufferSource) =>
    s.schedule(digest(algorithm, data)),
  );
};

/** @hime5 plover.idempotency.test.sent */
const sent = MutableRef.make(0);

const requestOf = (key: string): HttpServerRequest.HttpServerRequest =>
  HttpServerRequest.fromWeb(
    new Request("http://app.example/_api/add", {
      method: "POST",
      headers: { host: "app.example", "idempotency-key": key },
    }),
  );

/** @hime5 plover.idempotency.test.tally */
type Tally = Readonly<{
  runs: MutableRef.MutableRef<number>;
  active: MutableRef.MutableRef<number>;
  most: MutableRef.MutableRef<number>;
}>;

const tallied = (): Tally => ({
  runs: MutableRef.make(0),
  active: MutableRef.make(0),
  most: MutableRef.make(0),
});

const started = (tally: Tally): number => {
  MutableRef.increment(tally.active);
  MutableRef.set(tally.most, Math.max(MutableRef.get(tally.most), MutableRef.get(tally.active)));
  return MutableRef.incrementAndGet(tally.runs);
};

test("callers that share a key run the command one at a time, again only after a 5xx, and once it succeeds never more, however long it runs", () =>
  assert(
    asyncProperty(
      scheduler(),
      integer({ min: 2, max: MOST_CALLERS }),
      nat(MOST_CALLERS),
      boolean(),
      boolean(),
      (s, callers, failures, cached, slow) =>
        Effect.gen(function* sharedKey() {
          const failing = Math.min(failures, callers - 1);
          Reflect.deleteProperty(globalThis, "caches");
          if (cached) {
            scheduledCaches(s);
          }
          scheduledDigest(s);
          const clock = yield* TestClock.make();
          const tally = tallied();
          const command = Effect.sync(() => started(tally)).pipe(
            Effect.tap(() => (slow ? clock.adjust(PAST_KEEP) : Effect.void)),
            Effect.flatMap((nth) => Effect.promise(() => s.schedule(Promise.resolve(nth)))),
            Effect.map((nth) => {
              MutableRef.decrement(tally.active);
              return HttpServerResponse.empty({ status: nth > failing ? OK : SERVER_ERROR });
            }),
          );
          const key = String(MutableRef.incrementAndGet(sent));
          const calls = Arr.makeBy(callers, () =>
            idempotent(
              requestOf(key),
              "add",
              "{}",
            )(command).pipe(Effect.provideService(Clock.Clock, clock), Effect.runPromise),
          );
          yield* Effect.promise(() => s.waitFor(Promise.all(calls)));

          expect({
            runs: MutableRef.get(tally.runs),
            most: MutableRef.get(tally.most),
          }).toStrictEqual({
            runs: failing + 1,
            most: 1,
          });
        }).pipe(Effect.scoped, Effect.runPromise),
    ),
    { numRuns: RUNS },
  ));
