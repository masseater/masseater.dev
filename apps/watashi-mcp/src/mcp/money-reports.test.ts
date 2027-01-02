import { expect, it } from "@effect/vitest";
import { authInfoOf } from "@masseater.dev/mcp-tool-call";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { makeD1 } from "@r_masseater/kelvorin";
import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Record as Rec,
  Schema,
  pipe,
  String as Str,
  Boolean as Bool,
  Layer,
} from "effect";
import { beforeEach } from "vite-plus/test";

import { runToolIn, services } from "#/api/index.server.ts";
import { databaseOf } from "#/db/index.server.ts";
import type { Services } from "#/ledger/index.server.ts";

import { registerMoneyTools, MONEY_READ } from "./money-tools.server.ts";

/** @hime5 watashi-mcp.mcp.money-reports.test.d1 */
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

/** @hime5 watashi-mcp.mcp.money-reports.test.drizzled */
const drizzled = Layer.unwrap(d1.database.pipe(Effect.map(databaseOf)));

/** @hime5 watashi-mcp.mcp.money-reports.test.money-layer */
const moneyLayer: Layer.Layer<Services> = Layer.mergeAll(services, drizzled);

/** @hime5 watashi-mcp.mcp.money-reports.test.decodable */
type Decodable = Schema.ConstraintDecoder<unknown> & Schema.Constraint;

/** @hime5 watashi-mcp.mcp.money-reports.test.args */
type Args = Readonly<Record<string, unknown>>;

/** @hime5 watashi-mcp.mcp.money-reports.test.source */
type Source = (args: Args) => Effect.Effect<unknown>;

const decoded =
  <Target extends Decodable>(schema: Target) =>
  (source: Source) =>
  (args: Args): Effect.Effect<Target["Type"]> =>
    source(args).pipe(Effect.flatMap(Schema.decodeUnknownEffect(schema)), Effect.orDie);

/** @hime5 watashi-mcp.mcp.money-reports.test.tool */
type Tool = Readonly<{ name: string; fixed: Args }>;

/** @hime5 watashi-mcp.mcp.money-reports.test.called */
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

/** @hime5 watashi-mcp.mcp.money-reports.test.call-result */
const CallResult = Schema.Struct({
  content: Schema.Array(Schema.Struct({ type: Schema.String, text: Schema.String })),
  isError: Schema.optionalKey(Schema.Boolean),
});

const decodeResult = Schema.decodeEffect(
  Schema.fromJsonString(Schema.Struct({ result: CallResult })),
);

/** @hime5 watashi-mcp.mcp.money-reports.test.data-prefix */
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

/** @hime5 watashi-mcp.mcp.money-reports.test.import */
const IMPORT: Tool = { name: "money_import", fixed: {} };

const importCsv: Source = valueOf(IMPORT);

/** @hime5 watashi-mcp.mcp.money-reports.test.settings */
const SETTINGS = "money_settings";

const settings = (op: string): Source => valueOf({ name: SETTINGS, fixed: { op } });

/** @hime5 watashi-mcp.mcp.money-reports.test.report */
const REPORT = "money_report";

/** @hime5 watashi-mcp.mcp.money-reports.test.reported */
const Reported = Schema.Record(Schema.String, Schema.Unknown);

/** @hime5 watashi-mcp.mcp.money-reports.test.report-keys */
const REPORT_KEYS: Readonly<Record<string, string>> = {
  monthly: "months",
  flow: "flow",
  balance_sheet: "balanceSheet",
};

const report =
  (view: string): Source =>
  (args) =>
    valueOf({ name: REPORT, fixed: { view } })(args).pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Reported)),
      Effect.map((reported) => reported[REPORT_KEYS[view] ?? view]),
      Effect.orDie,
    );

const { resetDatabase } = d1;

/** @hime5 watashi-mcp.mcp.money-reports.test.october-to-november */
const OCTOBER_TO_NOVEMBER = { from: "2026-10", to: "2026-11" };

/** @hime5 watashi-mcp.mcp.money-reports.test.imported-schema */
const ImportedSchema = Schema.Struct({
  importId: Schema.OptionFromNullOr(Schema.String),
  added: Schema.Int,
  duplicates: Schema.Int,
});

const imported = decoded(ImportedSchema);

/** @hime5 watashi-mcp.mcp.money-reports.test.bank-csv */
const BANK_CSV = `"普通預金 入出金明細"
"口座番号","1234567"
年月日,お引出し,お預入れ,お取り扱い内容,メモ
2026/10/25,,"300,000",ｷﾕｳﾖ ｶﾌﾞｼｷｶﾞｲｼﾔｴｲ,
2026/10/27,"85,000",,ﾔﾁﾝ,10月分
2026/10/27,"85,000",,ﾔﾁﾝ,10月分
2026/11/10,"62,000",,ﾗｸﾃﾝｶ-ﾄﾞｻ-ﾋﾞｽ,
,,,"合計",
`;

/** @hime5 watashi-mcp.mcp.money-reports.test.bank-header-row */
const BANK_HEADER_ROW = 3;

/** @hime5 watashi-mcp.mcp.money-reports.test.bank-columns */
const BANK_COLUMNS = {
  date: "年月日",
  description: ["お取り扱い内容"],
  memo: "メモ",
  amount: { kind: "split", outflow: "お引出し", inflow: "お預入れ" },
};

/** @hime5 watashi-mcp.mcp.money-reports.test.import-bank */
const importBank = imported(importCsv)({
  account: "bank",
  source: "bank.csv",
  csv: BANK_CSV,
  headerRow: BANK_HEADER_ROW,
  columns: BANK_COLUMNS,
});

/** @hime5 watashi-mcp.mcp.money-reports.test.byte-order-mark */
const BYTE_ORDER_MARK = "\u{FEFF}";

/** @hime5 watashi-mcp.mcp.money-reports.test.card-csv */
const CARD_CSV = `${BYTE_ORDER_MARK}利用日,利用店名・商品名,利用金額
2026/10/03,CLOUDFLARE,"1,520"
2026/10/05,ＡＮＴＨＲＯＰＩＣ,"30,000"
2026/10/09,OPENROUTER INC,"1,500"
2026/10/12,fal.ai,"2,000"
2026/10/20,スーパーマーケット,"4,200"
2026/11/02,CLOUDFLARE,"1,600"
`;

/** @hime5 watashi-mcp.mcp.money-reports.test.card-columns */
const CARD_COLUMNS = {
  date: "利用日",
  description: ["利用店名・商品名"],
  amount: { kind: "signed", column: "利用金額", outflowPositive: true },
};

/** @hime5 watashi-mcp.mcp.money-reports.test.import-card */
const importCard = imported(importCsv)({
  account: "card",
  source: "card.csv",
  csv: CARD_CSV,
  columns: CARD_COLUMNS,
});

/** @hime5 watashi-mcp.mcp.money-reports.test.set-up-accounts */
const setUpAccounts = Effect.gen(function* setUpAccounts() {
  yield* settings("account")({ id: "bank", name: "銀行", class: "current-asset" });
  yield* settings("account")({ id: "card", name: "カード", class: "current-liability" });
});

beforeEach(() => Effect.runPromise(resetDatabase));

type Link = typeof LinkSchema.Type;

/** @hime5 watashi-mcp.mcp.money-reports.test.link-schema */
const LinkSchema = Schema.Struct({
  source: Schema.String,
  target: Schema.String,
  value: Schema.Finite,
});

/** @hime5 watashi-mcp.mcp.money-reports.test.flow-schema */
const FlowSchema = Schema.Struct({
  nodes: Schema.Array(Schema.Struct({ id: Schema.String, label: Schema.String })),
  links: Schema.Array(LinkSchema),
  income: Schema.Finite,
  expense: Schema.Finite,
});

/** @hime5 watashi-mcp.mcp.money-reports.test.months-schema */
const MonthsSchema = Schema.Array(
  Schema.Struct({
    month: Schema.String,
    income: Schema.Finite,
    expense: Schema.Finite,
    balance: Schema.Finite,
  }),
);

/** @hime5 watashi-mcp.mcp.money-reports.test.sheet-schema */
const SheetSchema = Schema.Struct({
  left: Schema.Struct({
    currentAssets: Schema.Finite,
    fixedAssets: Schema.Finite,
    debtExcess: Schema.Finite,
  }),
  right: Schema.Struct({
    currentLiabilities: Schema.Finite,
    fixedLiabilities: Schema.Finite,
    netAssets: Schema.Finite,
  }),
  accounts: Schema.Array(
    Schema.Struct({
      id: Schema.String,
      name: Schema.String,
      class: Schema.String,
      amount: Schema.Finite,
      basis: Schema.String,
    }),
  ),
});

const sheet = decoded(SheetSchema);

const flowOf = decoded(FlowSchema)(report("flow"));

/** @hime5 watashi-mcp.money-reports.test.set-up-rules */
const setUpRules = Effect.gen(function* setUpRules() {
  yield* settings("rule")({ pattern: "ヤチン", category: "housing" });
  yield* settings("rule")({ pattern: "キユウヨ", category: "salary" });
  yield* settings("rule")({ pattern: "ラクテンカ", category: "transfer" });
});

const totalOf = (links: readonly Link[], matches: (link: Link) => boolean): number =>
  pipe(
    links,
    Arr.filter(matches),
    Arr.map((link) => link.value),
    Num.sumAll,
  );

it.effect("サンキー図は振替を除き、左右の合計を貯金でそろえる", () =>
  Effect.gen(function* flow() {
    yield* setUpAccounts;
    yield* importBank;
    yield* importCard;
    yield* setUpRules;
    const { links, income, expense } = yield* flowOf(OCTOBER_TO_NOVEMBER);

    expect({ income, expense }).toStrictEqual({ income: 300_000, expense: 210_820 });
    expect(totalOf(links, ({ target }) => target === "total")).toBe(
      totalOf(links, ({ source }) => source === "total"),
    );
    expect(
      pipe(
        links,
        Arr.filter(({ source }) => source === "expense:infrastructure"),
        Arr.map(({ target, value: amount }) => [target, amount] as const),
        Rec.fromEntries,
      ),
    ).toStrictEqual({
      "expense:infrastructure:Cloudflare": 3120,
      "expense:infrastructure:Claude": 30_000,
      "expense:infrastructure:OpenRouter": 1500,
      "expense:infrastructure:fal": 2000,
    });
    expect(
      pipe(
        links,
        Arr.findFirst(({ target }) => target === "expense:savings"),
      ),
    ).toStrictEqual(Option.some({ source: "total", target: "expense:savings", value: 89_180 }));
  }),
);

it.effect("月ごとの収支は取引の無い月も 0 で返す", () =>
  Effect.gen(function* months() {
    yield* setUpAccounts;
    yield* importCard;
    const result = yield* decoded(MonthsSchema)(report("monthly"))({
      from: "2026-09",
      to: "2026-11",
    });

    expect(result).toStrictEqual([
      { month: "2026-09", income: 0, expense: 0, balance: 0 },
      { month: "2026-10", income: 0, expense: 39_220, balance: -39_220 },
      { month: "2026-11", income: 0, expense: 1600, balance: -1600 },
    ]);
  }),
);

it.effect("貸借対照表は残高の記録に後の取引を足し、負債は借りている額で数える", () =>
  Effect.gen(function* balance() {
    yield* setUpAccounts;
    yield* importBank;
    yield* importCard;
    yield* settings("balance")({ account: "bank", date: "2026-10-26", balance: 500_000 });
    const result = yield* sheet(report("balance_sheet"))({ from: "2026-10" });

    expect(result.left).toStrictEqual({ currentAssets: 330_000, fixedAssets: 0, debtExcess: 0 });
    expect(result.right).toStrictEqual({
      currentLiabilities: 39_220,
      fixedLiabilities: 0,
      netAssets: 290_780,
    });
    expect(result.accounts).toStrictEqual([
      { id: "bank", name: "銀行", class: "current-asset", amount: 330_000, basis: "snapshot" },
      {
        id: "card",
        name: "カード",
        class: "current-liability",
        amount: 39_220,
        basis: "transactions",
      },
    ]);
  }),
);

it.effect("負債が資産を超えると債務超過に出す", () =>
  Effect.gen(function* excess() {
    yield* setUpAccounts;
    yield* importCard;
    const result = yield* sheet(report("balance_sheet"))({ from: "2026-11" });

    expect({ debtExcess: result.left.debtExcess, netAssets: result.right.netAssets }).toStrictEqual(
      {
        debtExcess: 40_820,
        netAssets: 0,
      },
    );
  }),
);
