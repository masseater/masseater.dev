import { expect, it } from "@effect/vitest";
import { makeD1 } from "@masseater.dev/d1-test";
import { Effect, MutableRef, Array as Arr } from "effect";
import { beforeEach } from "vite-plus/test";

import { frontDoor } from "./front-door.ts";
import type { FrontDoorBindings } from "./front-door.ts";

/** @hime5 kikite.kikite.test.test-d1 */
const testD1 = makeD1({
  migrations: new URL("../migrations/", import.meta.url).href,
  tables: ["sessions"],
});

/** @hime5 kikite.kikite.test.reached */
const reached = MutableRef.make<readonly string[]>([]);

/** @hime5 kikite.kikite.test.interviewer */
const interviewer = {
  fetch: (request: Request): Promise<Response> => {
    MutableRef.update(reached, Arr.append(new URL(request.url).pathname));
    return Promise.resolve(Response.json({ leads: [] }));
  },
};

/** @hime5 kikite.kikite.test.bindings */
const bindings: Effect.Effect<FrontDoorBindings> = testD1.database.pipe(
  Effect.map((sessions) => ({
    SESSIONS: sessions,
    INTERVIEWER: { getByName: (): typeof interviewer => interviewer },
  })),
);

const { resetDatabase } = testD1;

/** @hime5 kikite.kikite.test.sent */
type Sent = Readonly<{
  path: string;
  method: string;
  headers: Readonly<Record<string, string>>;
}>;

/** @hime5 kikite.kikite.test.origin */
const ORIGIN = "https://kikite.test";

/** @hime5 kikite.kikite.test.ok */
const OK = 200;

/** @hime5 kikite.kikite.test.forbidden */
const FORBIDDEN = 403;

/** @hime5 kikite.kikite.test.not-found */
const NOT_FOUND = 404;

/** @hime5 kikite.kikite.test.unsupported-media-type */
const UNSUPPORTED_MEDIA_TYPE = 415;

/** @hime5 kikite.kikite.test.json-body */
const JSON_BODY = { "content-type": "application/json" };

/** @hime5 kikite.kikite.test.from-another-site */
const FROM_ANOTHER_SITE = { ...JSON_BODY, origin: "https://evil.example" };

/** @hime5 kikite.kikite.test.as-a-form */
const AS_A_FORM = { "content-type": "text/plain" };

/** @hime5 kikite.kikite.test.correction */
const CORRECTION = "/api/correction";

/** @hime5 kikite.kikite.test.writes */
const WRITES = [
  { path: CORRECTION, method: "POST" },
  { path: "/api/research", method: "POST" },
  { path: "/api/sessions/0b6f7c1e-2f3a-4d5b-8c9d-0e1f2a3b4c5d", method: "PUT" },
];

const statusOf = ({ path, method, headers }: Sent): Effect.Effect<number> =>
  bindings.pipe(
    Effect.flatMap((bound) =>
      Effect.promise(() =>
        frontDoor(bound)(new Request(`${ORIGIN}${path}`, { method, headers, body: "{}" })),
      ),
    ),
    Effect.map(({ status }) => status),
  );

const statusesWith = (
  headers: Readonly<Record<string, string>>,
): Effect.Effect<readonly number[]> =>
  Effect.forEach(WRITES, (write) => statusOf({ ...write, headers }), { concurrency: 1 });

beforeEach(() => {
  MutableRef.set(reached, []);
  return Effect.runPromise(resetDatabase);
});

it.effect("refuses every write that another site makes the browser send", () =>
  Effect.gen(function* test() {
    const statuses = yield* statusesWith(FROM_ANOTHER_SITE);

    expect(statuses).toStrictEqual([FORBIDDEN, FORBIDDEN, FORBIDDEN]);
    expect(MutableRef.get(reached)).toStrictEqual([]);
  }),
);

it.effect("refuses every body that is not sent as JSON", () =>
  Effect.gen(function* test() {
    const statuses = yield* statusesWith(AS_A_FORM);

    expect(statuses).toStrictEqual([
      UNSUPPORTED_MEDIA_TYPE,
      UNSUPPORTED_MEDIA_TYPE,
      UNSUPPORTED_MEDIA_TYPE,
    ]);
    expect(MutableRef.get(reached)).toStrictEqual([]);
  }),
);

it.effect("hands the interviewer a write from its own page or from no browser", () =>
  Effect.gen(function* test() {
    const page = yield* statusOf({
      path: CORRECTION,
      method: "POST",
      headers: { ...JSON_BODY, origin: ORIGIN },
    });
    const agent = yield* statusOf({ path: CORRECTION, method: "POST", headers: JSON_BODY });

    expect([page, agent]).toStrictEqual([OK, OK]);
    expect(MutableRef.get(reached)).toStrictEqual([CORRECTION, CORRECTION]);
  }),
);

it.effect("does not start the interviewer for a path it does not serve", () =>
  Effect.gen(function* test() {
    const unknown = yield* statusOf({ path: "/api/unknown", method: "POST", headers: JSON_BODY });

    expect(unknown).toBe(NOT_FOUND);
    expect(MutableRef.get(reached)).toStrictEqual([]);
  }),
);
