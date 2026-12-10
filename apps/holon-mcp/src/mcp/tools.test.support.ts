import { makeD1 } from "@masseater.dev/d1-test";
import { authInfoOf } from "@masseater.dev/mcp-tool-call";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { Array as Arr, Boolean as Bool, Effect, Option, Schema, String as Str, pipe } from "effect";

import type { RequestBindings } from "#/claude-request/index.ts";

import { registerTools } from "./tools.ts";

/** @hime5 holon-mcp.tools.test.support.migrations */
const MIGRATIONS = new URL("../../migrations/", import.meta.url).href;

/** @hime5 holon-mcp.tools.test.support.d1 */
const d1 = makeD1({
  migrations: MIGRATIONS,
  tables: ["claude_requests"],
});

export const { resetDatabase } = d1;

/** @hime5 holon-mcp.tools.test.support.wakes */
export const wakes: {
  outcome: "fired" | "rejected";
  count: number;
  projects: (string | undefined)[];
} = {
  outcome: "fired",
  count: 0,
  projects: [],
};

/** @hime5 holon-mcp.tools.test.support.routine */
const routine: RequestBindings["CLAUDE_ROUTINE"] = {
  fire: (project) => {
    wakes.count += 1;
    wakes.projects.push(project);
    return Promise.resolve(wakes.outcome);
  },
  register: () => Promise.resolve(true),
};

/** @hime5 holon-mcp.tools.test.support.bindings */
export const bindings: Effect.Effect<RequestBindings> = d1.database.pipe(
  Effect.map((database) => ({ CLAUDE_REQUESTS: database, CLAUDE_ROUTINE: routine })),
);

/** @hime5 holon-mcp.tools.test.support.args */
export type Args = Readonly<Record<string, unknown>>;

/** @hime5 holon-mcp.tools.test.support.called */
export type Called = Readonly<{ isError: boolean; text: string }>;

/** @hime5 holon-mcp.tools.test.support.data-prefix */
const DATA_PREFIX = "data: ";

/** @hime5 holon-mcp.tools.test.support.call-result */
const CallResult = Schema.Struct({
  content: Schema.Array(Schema.Struct({ type: Schema.String, text: Schema.String })),
  isError: Schema.optionalKey(Schema.Boolean),
});

const decodeResult = Schema.decodeEffect(
  Schema.fromJsonString(Schema.Struct({ result: CallResult })),
);

const decodeJson = Schema.decodeEffect(Schema.fromJsonString(Schema.Unknown));

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const mcpRequest = (body: string): Request =>
  new Request("https://holon.masseater.dev/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body,
  });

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
    Arr.findFirstMap(dataLineOf),
    Option.getOrElse(() => text),
  );

export const call =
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
        createMcpHandler(() => registerTools(found)).fetch(mcpRequest(body), {
          authInfo: authInfoOf({ azp: client }),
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

export const value =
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

export const toolValue = (name: string): Effect.Effect<unknown> => value("claude-code")(name)({});
