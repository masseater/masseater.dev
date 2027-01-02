import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";

import type { Database } from "#/db/index.server.ts";
import { readMemoryAsOwner as readMemory } from "#/manage-memory/index.server.ts";

import { serveMemories } from "./conversation-api.server.ts";

const { resetDatabase, served: provided, gate, SIGNED } = watashi;

/** @hime5 watashi-mcp.memory-api.test.endpoint */
const ENDPOINT = "https://watashi.masseater.dev/api/memories";

/** @hime5 watashi-mcp.memory-api.test.ok */
const OK = 200;

/** @hime5 watashi-mcp.memory-api.test.bad-request */
const BAD_REQUEST = 400;

/** @hime5 watashi-mcp.memory-api.test.method-not-allowed */
const METHOD_NOT_ALLOWED = 405;

/** @hime5 watashi-mcp.memory-api.test.unprocessable */
const UNPROCESSABLE = 422;

/** @hime5 watashi-mcp.memory-api.test.one-revision */
const ONE_REVISION = 1;

/** @hime5 watashi-mcp.memory-api.test.two-revisions */
const TWO_REVISIONS = 2;

/** @hime5 watashi-mcp.mcp.memory-api.test.reply */
type Reply = Readonly<{ status: number; body: unknown }>;

/** @hime5 watashi-mcp.memory-api.test.bicycle */
const bicycle = {
  project: "個人PJ",
  name: "bicycle",
  description: "自転車の決まり",
  content: "週末だけ乗る",
};

/** @hime5 watashi-mcp.memory-api.test.train */
const train = { project: "個人PJ", name: "train", description: "電車", content: "平日に乗る" };

const replyOf = (response: Response): Effect.Effect<Reply> =>
  Effect.promise(() => response.json()).pipe(
    Effect.map((parsed) => ({ status: response.status, body: parsed })),
  );

const put = (body: unknown): Effect.Effect<Reply> =>
  Effect.promise(() => Response.json(body).text()).pipe(
    Effect.map(
      (text) =>
        new Request(ENDPOINT, {
          method: "PUT",
          headers: SIGNED,
          body: text,
        }),
    ),
    Effect.flatMap((request) => Effect.promise(() => serveMemories(gate)(request))),
    Effect.flatMap(replyOf),
  );

const decodeRevised = Schema.decodeUnknownEffect(
  Schema.Struct({ revisions: Schema.Array(Schema.Unknown) }),
);

const revisionsOf = (name: string): Effect.Effect<unknown, never, Database> =>
  readMemory({ project: "個人PJ", name, revisions: true }).pipe(
    Effect.flatMap(decodeRevised),
    Effect.map((read) => read.revisions),
    Effect.orDie,
  );

it.effect("Access を通った要求で作業メモをまとめて書く", () =>
  provided(
    Effect.gen(function* importsMemos() {
      yield* resetDatabase;
      const reply = yield* put({ memos: [bicycle, train] });

      expect(reply).toStrictEqual({ status: OK, body: { written: ["memory:1", "memory:2"] } });

      const read = yield* readMemory({ project: "個人PJ", name: "train" });

      expect(read).toMatchObject({ items: [{ content: "平日に乗る" }] });
    }),
  ),
);

it.effect("同じ内容を送り直してもリビジョンを増やさず、変えた項目だけ書き換える", () =>
  provided(
    Effect.gen(function* skipsUnchanged() {
      yield* resetDatabase;
      yield* put({ memos: [bicycle] });
      const again = yield* put({ memos: [bicycle] });

      expect(again).toStrictEqual({ status: OK, body: { written: ["memory:1"] } });

      const once = yield* revisionsOf("bicycle");

      expect(once).toHaveLength(ONE_REVISION);

      yield* put({ memos: [{ ...bicycle, content: "毎日乗る" }] });
      const twice = yield* revisionsOf("bicycle");

      expect(twice).toHaveLength(TWO_REVISIONS);
    }),
  ),
);

it.effect("書けない要素があれば 422 で理由と書けた ref を返す", () =>
  provided(
    Effect.gen(function* reportsPartial() {
      yield* resetDatabase;
      const missing = { project: "個人PJ", name: "missing", retract: true, reason: "不要" };
      const reply = yield* put({ memos: [bicycle, missing, train] });

      expect(reply).toMatchObject({
        status: UNPROCESSABLE,
        body: { errorTag: "MemoryNotFound", written: ["memory:1"] },
      });
    }),
  ),
);

it.effect("形の違う body は 400 で断る", () =>
  provided(
    Effect.gen(function* refusesShape() {
      yield* resetDatabase;
      const empty = yield* put({ memos: [] });

      expect(empty.status).toBe(BAD_REQUEST);

      const noContent = yield* put({ memos: [{ project: "個人PJ" }] });

      expect(noContent.status).toBe(BAD_REQUEST);
    }),
  ),
);

it.effect("PUT 以外のメソッドには 405 を返す", () =>
  provided(
    Effect.gen(function* refusesOtherMethods() {
      yield* resetDatabase;
      const request = new Request(ENDPOINT, { headers: SIGNED });
      const response = yield* Effect.promise(() => serveMemories(gate)(request));

      expect(response.status).toBe(METHOD_NOT_ALLOWED);
    }),
  ),
);
