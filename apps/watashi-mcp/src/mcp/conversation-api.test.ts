import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { serveConversations } from "./conversation-api.server.ts";

const {
  resetDatabase,
  served: provided,
  gate,
  SIGNED,
  uploads: objects,
  refusedPuts,
  points,
  sql,
} = watashi;

/** @hime5 watashi-mcp.conversation-api.test.endpoint */
const ENDPOINT = "https://watashi.masseater.dev/api/conversations";

/** @hime5 watashi-mcp.conversation-api.test.file */
const FILE = "kind=claude-code&session=session-1&file=main";

/** @hime5 watashi-mcp.conversation-api.test.first-object */
const FIRST_OBJECT = "claude-code/session-1/main/000000000000-10.jsonl.gz";

/** @hime5 watashi-mcp.conversation-api.test.gzip-first */
const GZIP_FIRST = 31;

/** @hime5 watashi-mcp.conversation-api.test.gzip-second */
const GZIP_SECOND = 139;

/** @hime5 watashi-mcp.conversation-api.test.gzip */
const GZIP = new Uint8Array([GZIP_FIRST, GZIP_SECOND]);

/** @hime5 watashi-mcp.conversation-api.test.zstd-magic */
const ZSTD_MAGIC = 4_247_762_216;

/** @hime5 watashi-mcp.conversation-api.test.zstd */
const ZSTD = new Uint8Array(new Uint32Array([ZSTD_MAGIC]).buffer);

/** @hime5 watashi-mcp.conversation-api.test.first-zstd-object */
const FIRST_ZSTD_OBJECT = "claude-code/session-1/main/000000000000-10.jsonl.zst";

/** @hime5 watashi-mcp.conversation-api.test.ok */
const OK = 200;

/** @hime5 watashi-mcp.conversation-api.test.unauthorized */
const UNAUTHORIZED = 401;

/** @hime5 watashi-mcp.conversation-api.test.conflict */
const CONFLICT = 409;

/** @hime5 watashi-mcp.conversation-api.test.server-error */
const SERVER_ERROR = 500;

/** @hime5 watashi-mcp.conversation-api.test.no-objects */
const NO_OBJECTS = 0;

/** @hime5 watashi-mcp.conversation-api.test.last */
const LAST = -1;

/** @hime5 watashi-mcp.conversation-api.test.one-object */
const ONE_OBJECT = 1;

/** @hime5 watashi-mcp.conversation-api.test.refuse-chunks */
const REFUSE_CHUNKS = `CREATE TRIGGER refuse_chunks BEFORE INSERT ON conversation_chunk
BEGIN SELECT RAISE(ABORT, 'refused by the test'); END`;

/** @hime5 watashi-mcp.mcp.conversation-api.test.reply */
type Reply = Readonly<{ status: number; body: unknown }>;

const replyOf = (response: Response): Effect.Effect<Reply> =>
  Effect.promise(() => response.json()).pipe(
    Effect.map((body) => ({ status: response.status, body })),
  );

const send = (request: Request): Effect.Effect<Reply> =>
  Effect.promise(() => serveConversations(gate)(request)).pipe(Effect.flatMap(replyOf));

const offsetWith = (headers: HeadersInit): Effect.Effect<Reply> =>
  send(new Request(`${ENDPOINT}?${FILE}`, { headers }));

/** @hime5 watashi-mcp.conversation-api.test.offset */
const offset = offsetWith(SIGNED);

const chunk = (range: Readonly<{ start: number; end: number }>, body = GZIP): Request =>
  new Request(
    `${ENDPOINT}?${FILE}&start=${range.start}&end=${range.end}&redactions=0&cwd=%2Fhome&source=claude-code-local&remoteSession=`,
    { method: "PUT", headers: SIGNED, body },
  );

/** @hime5 watashi-mcp.conversation-api.test.first */
const FIRST = { start: 0, end: 10 };

/** @hime5 watashi-mcp.conversation-api.test.reset */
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

it.effect("zstd の本文は .jsonl.zst として置く", () =>
  provided(
    Effect.gen(function* storesZstd() {
      yield* reset;
      const stored = yield* send(chunk(FIRST, ZSTD));

      expect(stored).toStrictEqual({ status: OK, body: { committed: FIRST.end } });
      expect([...objects.keys()]).toStrictEqual([FIRST_ZSTD_OBJECT]);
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
