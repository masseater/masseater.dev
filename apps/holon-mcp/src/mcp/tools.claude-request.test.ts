import { expect, it } from "@effect/vitest";
import { authInfoOf } from "@masseater.dev/mcp-tool-call";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { makeD1 } from "@r_masseater/kelvorin";
import { Array as Arr, Effect, Option, Schema, pipe, String as Str, Boolean as Bool } from "effect";
import { beforeEach } from "vite-plus/test";

import type { RequestBindings } from "#/claude-request/index.ts";

import { holonServer } from "./tools.ts";

/** @hime5 holon-mcp.tools.claude-request.test.args */
type Args = Readonly<Record<string, unknown>>;

/** @hime5 holon-mcp.tools.claude-request.test.called */
type Called = Readonly<{ isError: boolean; text: string }>;

/** @hime5 holon-mcp.tools.claude-request.test.owner */
const OWNER = "owner@example.com";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @hime5 holon-mcp.tools.claude-request.test.migrations */
const MIGRATIONS = new URL("../../migrations/", import.meta.url).href;

/** @hime5 holon-mcp.tools.claude-request.test.d1 */
const d1 = makeD1({
  migrations: MIGRATIONS,
  tables: ["claude_requests"],
});

/** @hime5 holon-mcp.tools.claude-request.test.wakes */
const wakes: {
  outcome: Exclude<Awaited<ReturnType<RequestBindings["CLAUDE_ROUTINE"]["fire"]>>, "waiting">;
  count: number;
  projects: (string | undefined)[];
} = {
  outcome: "fired",
  count: 0,
  projects: [],
};

/** @hime5 holon-mcp.tools.claude-request.test.routine */
const routine: RequestBindings["CLAUDE_ROUTINE"] = {
  fire: (project) => {
    wakes.count += 1;
    wakes.projects.push(project);
    return Promise.resolve(wakes.outcome);
  },
  register: () => Promise.resolve(true),
  unregister: () => Promise.resolve(true),
};

/** @hime5 holon-mcp.tools.claude-request.test.bindings */
const bindings: Effect.Effect<RequestBindings> = d1.database.pipe(
  Effect.map((database) => ({ CLAUDE_REQUESTS: database, CLAUDE_ROUTINE: routine })),
);

const mcpRequest = (body: string): Request =>
  new Request("https://holon.masseater.dev/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body,
  });

/** @hime5 holon-mcp.tools.claude-request.test.call-result */
const CallResult = Schema.Struct({
  content: Schema.Array(Schema.Struct({ type: Schema.String, text: Schema.String })),
  isError: Schema.optionalKey(Schema.Boolean),
});

const decodeResult = Schema.decodeEffect(
  Schema.fromJsonString(Schema.Struct({ result: CallResult })),
);

/** @hime5 holon-mcp.tools.claude-request.test.data-prefix */
const DATA_PREFIX = "data: ";

const dataLineOf = (line: string): Option.Option<string> => {
  if (!Str.startsWith(DATA_PREFIX)(line) || line.length === DATA_PREFIX.length) {
    return Option.none();
  }
  return Option.some(Str.slice(DATA_PREFIX.length)(line));
};

const payloadOf = (text: string): string =>
  pipe(
    text,
    Str.split("\n"),
    Arr.findFirst(dataLineOf),
    Option.getOrElse(() => text),
  );

const call =
  (client: string) =>
  (name: string) =>
  (args: Args): Effect.Effect<Called> =>
    Effect.gen(function* called() {
      const body = yield* encodeJson({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      });
      const found = yield* bindings;
      const response = yield* Effect.promise(() =>
        createMcpHandler(holonServer(found)).fetch(mcpRequest(body), {
          authInfo: authInfoOf({
            claims: { email: OWNER },
            headers: new Headers({ "x-forwarded-user-agent": client }),
          }),
        }),
      );
      const text = yield* Effect.promise(() => response.text());
      const { result } = yield* decodeResult(payloadOf(text));
      const joined = pipe(
        result.content,
        Arr.map((item) => item.text),
        Arr.join("\n"),
      );
      return { isError: result.isError ?? false, text: joined };
    }).pipe(Effect.orDie);

const { resetDatabase } = d1;

const decodeJson = Schema.decodeEffect(Schema.fromJsonString(Schema.Unknown));

const value =
  (client: string) =>
  (name: string) =>
  (args: Args): Effect.Effect<unknown> =>
    call(client)(name)(args).pipe(
      Effect.flatMap(({ isError, text }) =>
        Bool.match(isError, {
          onTrue: () => Effect.die(text),
          onFalse: () => decodeJson(text).pipe(Effect.orDie),
        }),
      ),
    );

beforeEach(() => {
  wakes.outcome = "rejected";
  wakes.count = 0;
  wakes.projects = [];
  return Effect.runPromise(resetDatabase);
});

/** @hime5 holon-mcp.tools.claude-request.test.muse */
const MUSE = "muse";

/** @hime5 holon-mcp.tools.claude-request.test.from */
const FROM = "https://claude.ai/code/project/p?thread=s";

/** @hime5 holon-mcp.tools.claude-request.test.thread */
const THREAD = "claude-code";

/** @hime5 holon-mcp.tools.claude-request.test.thread-url */
const THREAD_URL = "https://claude.ai/code/project/p?thread=t";

/** @hime5 holon-mcp.tools.claude-request.test.missing-id */
const MISSING_ID = 99;

/** @hime5 holon-mcp.tools.claude-request.test.sent-once */
const SENT_ONCE = 1;

/** @hime5 holon-mcp.tools.claude-request.test.request-row */
const RequestRow = Schema.Struct({
  id: Schema.Int,
  text: Schema.String,
  sender: Schema.String,
  client: Schema.NullOr(Schema.String),
  declaredFrom: Schema.NullOr(Schema.String),
  takenAt: Schema.NullOr(Schema.Int),
  threadUrl: Schema.NullOr(Schema.String),
  reply: Schema.NullOr(Schema.String),
});

const decodeRows = Schema.decodeUnknownEffect(
  Schema.Struct({ requests: Schema.Array(RequestRow) }),
);

const decodeId = Schema.decodeUnknownEffect(Schema.Struct({ id: Schema.Int }));

const decodeSent = Schema.decodeUnknownEffect(
  Schema.Struct({ id: Schema.Int, woke: Schema.String }),
);

const send = (text: string): Effect.Effect<number> =>
  value(MUSE)("send_to_claude")({ text, from: FROM }).pipe(
    Effect.flatMap(decodeId),
    Effect.map(({ id }) => id),
    Effect.orDie,
  );

/** @hime5 holon-mcp.tools.claude-request.test.take */
const take = value(THREAD)("take_claude_requests")({}).pipe(
  Effect.flatMap(decodeRows),
  Effect.map(({ requests }) => requests),
  Effect.orDie,
);

const list = (args: Args): Effect.Effect<readonly (typeof RequestRow.Type)[]> =>
  value(MUSE)("list_claude_replies")(args).pipe(
    Effect.flatMap(decodeRows),
    Effect.map(({ requests }) => requests),
    Effect.orDie,
  );

it.effect("送った依頼は 1 度だけ、古い順に受け取られる", () =>
  Effect.gen(function* takenOnce() {
    const first = yield* send("記事を直して");
    const second = yield* send("テストを足して");
    const taken = yield* take;
    const again = yield* take;

    expect(
      pipe(
        taken,
        Arr.map(({ id, text, sender, client, declaredFrom }) => ({
          id,
          text,
          sender,
          client,
          declaredFrom,
        })),
      ),
    ).toStrictEqual([
      { id: first, text: "記事を直して", sender: OWNER, client: MUSE, declaredFrom: FROM },
      { id: second, text: "テストを足して", sender: OWNER, client: MUSE, declaredFrom: FROM },
    ]);
    expect(again).toStrictEqual([]);
  }),
);

it.effect("返事とスレッドの URL は送った側の一覧に出る", () =>
  Effect.gen(function* replied() {
    const id = yield* send("記事を直して");
    yield* take;
    yield* value(THREAD)("reply_to_request")({ id, reply: "直した", threadUrl: THREAD_URL });
    const rows = yield* list({});

    expect(rows).toMatchObject([{ id, reply: "直した", threadUrl: THREAD_URL }]);
    expect(
      pipe(
        rows,
        Arr.every(({ takenAt }) => takenAt !== null),
      ),
    ).toBe(true);
  }),
);

it.effect("スレッドの URL が無くても返事は受け付ける", () =>
  Effect.gen(function* withoutUrl() {
    const id = yield* send("記事を直して");
    yield* take;
    const result = yield* value(THREAD)("reply_to_request")({ id, reply: "直した" });
    const rows = yield* list({});

    expect(result).toStrictEqual({ id, replied: true });
    expect(rows).toMatchObject([
      { id, reply: "直した", threadUrl: Option.getOrNull(Option.none()) },
    ]);
  }),
);

it.effect("after を渡すと、その id より後だけを古い順に返す", () =>
  Effect.gen(function* afterId() {
    const first = yield* send("1");
    const second = yield* send("2");
    const third = yield* send("3");
    const rows = yield* list({ after: first });

    expect(
      pipe(
        rows,
        Arr.map(({ id }) => id),
      ),
    ).toStrictEqual([second, third]);
  }),
);

it.effect("無い id への返事は replied: false を返す", () =>
  Effect.gen(function* missing() {
    const result = yield* value(THREAD)("reply_to_request")({
      id: MISSING_ID,
      reply: "直した",
      threadUrl: THREAD_URL,
    });

    expect(result).toStrictEqual({ id: MISSING_ID, replied: false });
  }),
);

it.effect("空の依頼は受け付けない", () =>
  Effect.gen(function* empty() {
    const { isError } = yield* call(MUSE)("send_to_claude")({ text: "", from: FROM });
    const taken = yield* take;

    expect(isError).toBe(true);
    expect(taken).toStrictEqual([]);
  }),
);

it.effect("名乗らない依頼は受け付けない", () =>
  Effect.gen(function* anonymous() {
    const { isError } = yield* call(MUSE)("send_to_claude")({ text: "記事を直して" });
    const taken = yield* take;

    expect(isError).toBe(true);
    expect(taken).toStrictEqual([]);
  }),
);

it.effect("送った依頼は未取得のまま残し、本文なしでプロジェクトを起こす", () =>
  Effect.gen(function* woken() {
    wakes.outcome = "fired";
    const sent = yield* value(MUSE)("send_to_claude")({ text: "記事を直して", from: FROM }).pipe(
      Effect.flatMap(decodeSent),
      Effect.orDie,
    );
    const taken = yield* take;

    expect(sent.woke).toBe("fired");
    expect(wakes.count).toBe(SENT_ONCE);
    expect(
      pipe(
        taken,
        Arr.map(({ id, text }) => ({ id, text })),
      ),
    ).toStrictEqual([{ id: sent.id, text: "記事を直して" }]);
  }),
);

it.effect("起こせなかった依頼は未取得のまま残り、受け取りタスクが拾える", () =>
  Effect.gen(function* rejected() {
    const sent = yield* value(MUSE)("send_to_claude")({ text: "記事を直して", from: FROM }).pipe(
      Effect.flatMap(decodeSent),
      Effect.orDie,
    );
    const taken = yield* take;

    expect(sent.woke).toBe("rejected");
    expect(
      pipe(
        taken,
        Arr.map(({ id }) => id),
      ),
    ).toStrictEqual([sent.id]);
  }),
);

it.effect("中継のルーティンを broker に登録する", () =>
  Effect.gen(function* registered() {
    const result = yield* value(MUSE)("register_claude_routine")({
      triggerId: "trig_01Test",
      token: "sk-ant-oat01-test",
    });

    expect(result).toStrictEqual({ registered: true });
  }),
);
