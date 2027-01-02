import { expect, it } from "@effect/vitest";
import { authInfoOf } from "@masseater.dev/mcp-tool-call";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { makeD1 } from "@r_masseater/kelvorin";
import {
  Array as Arr,
  Effect,
  Option,
  pipe,
  Schema,
  String as Str,
  Boolean as Bool,
  Layer,
} from "effect";
import { beforeEach } from "vite-plus/test";

import { runToolIn, services } from "#/api/index.server.ts";
import { databaseOf } from "#/db/index.server.ts";
import type { Services } from "#/ledger/index.server.ts";

import { registerMoneyTools, MONEY_READ } from "./money-tools.server.ts";

/** @hime5 watashi-mcp.money-categories.test.d1 */
const d1 = makeD1({
  migrations: new URL("../../drizzle/", import.meta.url).href,
  tables: [
    "ledger_transaction",
    "ledger_import",
    "ledger_balance",
    "ledger_category_rule",
    "ledger_account",
  ],
});

/** @hime5 watashi-mcp.money-categories.test.drizzled */
const drizzled = Layer.unwrap(d1.database.pipe(Effect.map(databaseOf)));

/** @hime5 watashi-mcp.money-categories.test.money-layer */
const moneyLayer: Layer.Layer<Services> = Layer.mergeAll(services, drizzled);

/** @hime5 watashi-mcp.money-categories.test.decodable */
type Decodable = Schema.ConstraintDecoder<unknown> & Schema.Constraint;

/** @hime5 watashi-mcp.money-categories.test.args */
type Args = Readonly<Record<string, unknown>>;

/** @hime5 watashi-mcp.money-categories.test.source */
type Source = (args: Args) => Effect.Effect<unknown>;

const decoded =
  <Target extends Decodable>(schema: Target) =>
  (source: Source) =>
  (args: Args): Effect.Effect<Target["Type"]> =>
    source(args).pipe(Effect.flatMap(Schema.decodeUnknownEffect(schema)), Effect.orDie);

/** @hime5 watashi-mcp.money-categories.test.tool */
type Tool = Readonly<{ name: string; fixed: Args }>;

/** @hime5 watashi-mcp.money-categories.test.called */
type Called = Readonly<{ isError: boolean; text: string }>;

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const runTool = runToolIn(moneyLayer);

const mcpRequest = (body: string): Request =>
  new Request("https://watashi.masseater.dev/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body,
  });

const respond = (body: string): Promise<Response> =>
  createMcpHandler(() =>
    pipe(
      new McpServer({ name: "watashi", version: "0.0.0" }),
      registerMoneyTools(runTool),
      MONEY_READ.register(runTool),
    ),
  ).fetch(mcpRequest(body), {
    authInfo: authInfoOf({
      claims: { email: "owner@example.com" },
      headers: new Headers({ "x-forwarded-user-agent": "claude-code" }),
    }),
  });

/** @hime5 watashi-mcp.money-categories.test.call-result */
const CallResult = Schema.Struct({
  content: Schema.Array(Schema.Struct({ type: Schema.String, text: Schema.String })),
  isError: Schema.optionalKey(Schema.Boolean),
});

const decodeResult = Schema.decodeEffect(
  Schema.fromJsonString(Schema.Struct({ result: CallResult })),
);

/** @hime5 watashi-mcp.money-categories.test.data-prefix */
const DATA_PREFIX = "data: ";

const payloadOf = (text: string): string =>
  pipe(
    Str.split("\n")(text),
    Arr.findFirst((line) => Str.startsWith(DATA_PREFIX)(line) && line.length > DATA_PREFIX.length),
    Option.map(Str.slice(DATA_PREFIX.length)),
    Option.getOrElse(() => text),
  );

const call = ({ name, fixed }: Tool): ((args: Args) => Effect.Effect<Called>) =>
  Effect.fn(function* called(args: Args): Effect.fn.Return<Called, Schema.SchemaError> {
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
  }, Effect.orDie);

const decodeJson = Schema.decodeEffect(Schema.fromJsonString(Schema.Unknown));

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

const read = (view: string): Source => valueOf({ name: "money_read", fixed: { view } });

/** @hime5 watashi-mcp.money-categories.test.import */
const IMPORT: Tool = { name: "money_import", fixed: {} };

const importCsv: Source = valueOf(IMPORT);

/** @hime5 watashi-mcp.money-categories.test.settings */
const SETTINGS = "money_settings";

const settings = (op: string): Source => valueOf({ name: SETTINGS, fixed: { op } });

const { resetDatabase } = d1;

/** @hime5 watashi-mcp.money-categories.test.row-schema */
const RowSchema = Schema.Struct({
  id: Schema.Int,
  date: Schema.String,
  amount: Schema.Int,
  description: Schema.String,
  category: Schema.String,
  label: Schema.OptionFromNullOr(Schema.String),
  manual: Schema.Boolean,
});

/** @hime5 watashi-mcp.money-categories.test.page-schema */
const PageSchema = Schema.Struct({
  transactions: Schema.Array(RowSchema),
  next: Schema.OptionFromNullOr(Schema.String),
});

const page = decoded(PageSchema);

/** @hime5 watashi-mcp.money-categories.test.october-to-november */
const OCTOBER_TO_NOVEMBER = { from: "2026-10", to: "2026-11" };

/** @hime5 watashi-mcp.money-categories.test.all-rows */
const allRows = page(read("transactions"))(OCTOBER_TO_NOVEMBER).pipe(
  Effect.map(({ transactions }) => transactions),
);

/** @hime5 watashi-mcp.money-categories.test.imported-schema */
const ImportedSchema = Schema.Struct({
  importId: Schema.OptionFromNullOr(Schema.String),
  added: Schema.Int,
  duplicates: Schema.Int,
});

const imported = decoded(ImportedSchema);

/** @hime5 watashi-mcp.money-categories.test.bank-csv */
const BANK_CSV = `"普通預金 入出金明細"
"口座番号","1234567"
年月日,お引出し,お預入れ,お取り扱い内容,メモ
2026/10/25,,"300,000",ｷﾕｳﾖ ｶﾌﾞｼｷｶﾞｲｼﾔｴｲ,
2026/10/27,"85,000",,ﾔﾁﾝ,10月分
2026/10/27,"85,000",,ﾔﾁﾝ,10月分
2026/11/10,"62,000",,ﾗｸﾃﾝｶ-ﾄﾞｻ-ﾋﾞｽ,
,,,"合計",
`;

/** @hime5 watashi-mcp.money-categories.test.bank-header-row */
const BANK_HEADER_ROW = 3;

/** @hime5 watashi-mcp.money-categories.test.bank-columns */
const BANK_COLUMNS = {
  date: "年月日",
  description: ["お取り扱い内容"],
  memo: "メモ",
  amount: { kind: "split", outflow: "お引出し", inflow: "お預入れ" },
};

/** @hime5 watashi-mcp.money-categories.test.import-bank */
const importBank = imported(importCsv)({
  account: "bank",
  source: "bank.csv",
  csv: BANK_CSV,
  headerRow: BANK_HEADER_ROW,
  columns: BANK_COLUMNS,
});

type Row = typeof RowSchema.Type;

const rowOf =
  (description: string) =>
  (rows: readonly Row[]): Row =>
    pipe(
      rows,
      Arr.findFirst((row) => row.description === description),
      Option.getOrThrow,
    );

/** @hime5 watashi-mcp.money-categories.test.set-up-accounts */
const setUpAccounts = Effect.gen(function* setUpAccounts() {
  yield* settings("account")({ id: "bank", name: "銀行", class: "current-asset" });
  yield* settings("account")({ id: "card", name: "カード", class: "current-liability" });
});

beforeEach(() => Effect.runPromise(resetDatabase));

/** @hime5 watashi-mcp.money-categories.test.rent-row */
const rentRow = allRows.pipe(Effect.map((rows) => rowOf("ヤチン")(rows)));

it.effect("規則を足すと、手で決めた取引を除いて既存の取引に当て直す", () =>
  Effect.gen(function* rules() {
    yield* setUpAccounts;
    yield* importBank;
    const before = yield* allRows;
    yield* settings("category")({
      transactionId: rowOf("ラクテンカ-ドサ-ビス")(before).id,
      category: "transfer",
    });
    yield* settings("rule")({ pattern: "ﾔﾁﾝ", category: "housing" });
    yield* settings("rule")({ pattern: "キュウヨ", category: "salary" });
    yield* settings("rule")({ pattern: "キユウヨ", category: "salary" });
    yield* settings("rule")({ pattern: "らくてん", category: "food" });
    const after = yield* allRows;

    expect(
      pipe(
        after,
        Arr.map(({ category, manual }) => ({ category, manual })),
      ),
    ).toStrictEqual([
      { category: "transfer", manual: true },
      { category: "housing", manual: false },
      { category: "housing", manual: false },
      { category: "salary", manual: false },
    ]);
  }),
);

it.effect("auto で手の決定をやめると規則に戻り、規則を消すと既定に戻る", () =>
  Effect.gen(function* auto() {
    yield* setUpAccounts;
    yield* importBank;
    yield* settings("rule")({
      pattern: "ヤチン",
      category: "housing",
      label: "家賃",
    });
    const rent = yield* rentRow;
    yield* settings("category")({ transactionId: rent.id, category: "living" });
    yield* settings("category")({ transactionId: rent.id, category: "auto" });
    const restored = yield* rentRow;
    yield* settings("delete_rule")({ pattern: "ヤチン" });
    const removed = yield* rentRow;

    expect(
      pipe(
        [restored, removed],
        Arr.map(({ category, label }) => ({ category, label })),
      ),
    ).toStrictEqual([
      { category: "housing", label: Option.some("家賃") },
      { category: "other-expense", label: Option.none() },
    ]);
  }),
);

it.effect("設定は組み込みの規則と自分で足した規則を分けて返す", () =>
  Effect.gen(function* listing() {
    yield* setUpAccounts;
    yield* settings("rule")({ pattern: "ヤチン", category: "housing" });
    const result = yield* read("settings")({});

    expect(result).toMatchObject({
      rules: { user: [{ pattern: "ヤチン", category: "housing" }] },
    });
  }),
);
