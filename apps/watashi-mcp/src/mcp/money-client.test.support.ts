import { authInfoOf } from "@masseater.dev/mcp-tool-call";
import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { Array as Arr, Boolean as Bool, Effect, Option, Schema, String as Str, pipe } from "effect";

import { runToolIn } from "#/api/index.server.ts";

import { moneyLayer } from "./money-d1.test.support.ts";
import { MONEY_READ, registerMoneyTools } from "./money-tools.server.ts";

/** @hime5 watashi-mcp.mcp.money-client.test.support.args */
export type Args = Readonly<Record<string, unknown>>;

/** @hime5 watashi-mcp.mcp.money-client.test.support.called */
export type Called = Readonly<{ isError: boolean; text: string }>;

/** @hime5 watashi-mcp.mcp.money-client.test.support.tool */
export type Tool = Readonly<{ name: string; fixed: Args }>;

/** @hime5 watashi-mcp.mcp.money-client.test.support.decodable */
export type Decodable = Schema.ConstraintDecoder<unknown> & Schema.Constraint;

/** @hime5 watashi-mcp.money-client.test.support.data-prefix */
const DATA_PREFIX = "data: ";

/** @hime5 watashi-mcp.mcp.money-client.test.support.call-result */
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
  new Request("https://watashi.masseater.dev/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body,
  });

const payloadOf = (text: string): string =>
  pipe(
    Str.split("\n")(text),
    Arr.findFirst((line) => Str.startsWith(DATA_PREFIX)(line) && line.length > DATA_PREFIX.length),
    Option.map(Str.slice(DATA_PREFIX.length)),
    Option.getOrElse(() => text),
  );

const runTool = runToolIn(moneyLayer);

const respond = (body: string): Promise<Response> =>
  createMcpHandler(() =>
    pipe(
      new McpServer({ name: "watashi", version: "0.0.0" }),
      registerMoneyTools(runTool),
      MONEY_READ.register(runTool),
    ),
  ).fetch(mcpRequest(body), {
    authInfo: authInfoOf({ azp: "claude-code" }),
  });

/** @hime5 watashi-mcp.money-client.test.support.report-keys */
const REPORT_KEYS: Readonly<Record<string, string>> = {
  monthly: "months",
  flow: "flow",
  balance_sheet: "balanceSheet",
};

/** @hime5 watashi-mcp.money-client.test.support.settings */
const SETTINGS = "money_settings";

/** @hime5 watashi-mcp.money-client.test.support.import */
const IMPORT: Tool = { name: "money_import", fixed: {} };

/** @hime5 watashi-mcp.money-client.test.support.report */
const REPORT = "money_report";

export const call =
  ({ name, fixed }: Tool) =>
  (args: Args): Effect.Effect<Called> =>
    Effect.gen(function* called() {
      const body = yield* encodeJson({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: { ...fixed, ...args } },
      });
      const response = yield* Effect.promise(() => respond(body));
      const text = yield* Effect.promise(() => response.text());
      const { result } = yield* decodeResult(payloadOf(text));
      const joined = pipe(
        result.content,
        Arr.map((item) => item.text),
        Arr.join("\n"),
      );
      return { isError: result.isError ?? false, text: joined };
    }).pipe(Effect.orDie);

const valueOf =
  (tool: Tool) =>
  (args: Args): Effect.Effect<unknown> =>
    call(tool)(args).pipe(
      Effect.flatMap(({ isError, text }) =>
        Bool.match(isError, {
          onTrue: () => Effect.die(text),
          onFalse: () => decodeJson(text).pipe(Effect.orDie),
        }),
      ),
    );

/** @hime5 watashi-mcp.mcp.money-client.test.support.source */
export type Source = (args: Args) => Effect.Effect<unknown>;

export const settings = (op: string): Source => valueOf({ name: SETTINGS, fixed: { op } });

export const importCsv: Source = valueOf(IMPORT);

export const importCsvCall = call(IMPORT);

/** @hime5 watashi-mcp.mcp.money-client.test.support.reported */
const Reported = Schema.Record(Schema.String, Schema.Unknown);

export const report =
  (view: string): Source =>
  (args) =>
    valueOf({ name: REPORT, fixed: { view } })(args).pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Reported)),
      Effect.map((reported) => reported[REPORT_KEYS[view] ?? view]),
      Effect.orDie,
    );

export const read = (view: string): Source => valueOf({ name: "money_read", fixed: { view } });

export const decoded =
  <Target extends Decodable>(schema: Target) =>
  (source: Source) =>
  (args: Args): Effect.Effect<Target["Type"]> =>
    source(args).pipe(Effect.flatMap(Schema.decodeUnknownEffect(schema)), Effect.orDie);
