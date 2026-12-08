import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { serveConversations } from "./conversation-api.server.ts";
import {
  objects,
  points,
  refusedPuts,
  resetDatabase,
  provided,
  sql,
  gate,
  SIGNED_IN,
} from "./upload.test.support.ts";

const ENDPOINT = "https://watashi.masseater.dev/api/conversations";

const FILE = "kind=claude-code&session=session-1&file=main";

const FIRST_OBJECT = "claude-code/session-1/main/000000000000-10.jsonl.gz";

const GZIP_FIRST = 31;
const GZIP_SECOND = 139;

const GZIP = new Uint8Array([GZIP_FIRST, GZIP_SECOND]);

const OK = 200;
const UNAUTHORIZED = 401;
const CONFLICT = 409;
const SERVER_ERROR = 500;
const NO_OBJECTS = 0;
const LAST = -1;
const ONE_OBJECT = 1;

const REFUSE_CHUNKS = `CREATE TRIGGER refuse_chunks BEFORE INSERT ON conversation_chunk
BEGIN SELECT RAISE(ABORT, 'refused by the test'); END`;

type Reply = Readonly<{ status: number; body: unknown }>;

const replyOf = (response: Response): Effect.Effect<Reply> =>
  Effect.promise(() => response.json()).pipe(
    Effect.map((body) => ({ status: response.status, body })),
  );

const send = (request: Request): Effect.Effect<Reply> =>
  Effect.promise(() => serveConversations(gate)(request)).pipe(Effect.flatMap(replyOf));

const SIGNED: HeadersInit = { [SIGNED_IN]: "yes" };

const offsetWith = (headers: HeadersInit): Effect.Effect<Reply> =>
  send(new Request(`${ENDPOINT}?${FILE}`, { headers }));

const offset = offsetWith(SIGNED);

const chunk = (range: Readonly<{ start: number; end: number }>): Request =>
  new Request(
    `${ENDPOINT}?${FILE}&start=${range.start}&end=${range.end}&redactions=0&cwd=%2Fhome&source=claude-code-local&remoteSession=`,
    { method: "PUT", headers: SIGNED, body: GZIP },
  );

const FIRST = { start: 0, end: 10 };

const reset = Effect.sync(() => {
  objects.clear();
  refusedPuts.clear();
  points.splice(NO_OBJECTS);
}).pipe(Effect.andThen(resetDatabase));

it.effect("Access を通っていない要求は 401 で断る", () =>
  provided(
    Effect.gen(function* refusesUnsigned() {
      yield* reset;
      const reply = yield* offsetWith({});

      expect(reply).toStrictEqual({ status: UNAUTHORIZED, body: { error: "not signed in" } });
    }),
  ),
);

it.effect("Access を通った要求は受け、保存済みの末尾を返す", () =>
  provided(
    Effect.gen(function* acceptsSigned() {
      yield* reset;
      const before = yield* offset;

      expect(before).toStrictEqual({ status: OK, body: { committed: FIRST.start } });

      const stored = yield* send(chunk(FIRST));

      expect(stored).toStrictEqual({ status: OK, body: { committed: FIRST.end } });
      expect([...objects.keys()]).toStrictEqual([FIRST_OBJECT]);
    }),
  ),
);

it.effect("start が保存済みの末尾と違えば、409 で末尾を返す", () =>
  provided(
    Effect.gen(function* refusesWrongOffset() {
      yield* reset;
      yield* send(chunk(FIRST));
      const again = yield* send(chunk(FIRST));

      expect(again).toStrictEqual({ status: CONFLICT, body: { expected: FIRST.end } });
      expect(objects.size).toBe(ONE_OBJECT);
    }),
  ),
);

it.effect("R2 に置けなければ storage failed を返し、何も確定しない", () =>
  provided(
    Effect.gen(function* reportsPutFailure() {
      yield* reset;
      refusedPuts.add(FIRST_OBJECT);
      const reply = yield* send(chunk(FIRST));

      expect(reply).toStrictEqual({ status: SERVER_ERROR, body: { error: "storage failed" } });
      expect(points.at(LAST)).toMatchObject({ indexes: ["error"] });

      const after = yield* offset;

      expect(after).toStrictEqual({ status: OK, body: { committed: FIRST.start } });
    }),
  ),
);

it.effect("D1 に記録できなければ、置いたオブジェクトを消す", () =>
  provided(
    Effect.gen(function* discardsOrphan() {
      yield* reset;
      yield* sql(REFUSE_CHUNKS);
      const reply = yield* send(chunk(FIRST));
      yield* sql("DROP TRIGGER refuse_chunks");

      expect(reply).toStrictEqual({ status: SERVER_ERROR, body: { error: "storage failed" } });
      expect(objects.size).toBe(NO_OBJECTS);
    }),
  ),
);
