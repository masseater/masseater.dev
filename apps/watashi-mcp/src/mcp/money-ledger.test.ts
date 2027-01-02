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

/** @hime5 watashi-mcp.money-ledger.test.d1 */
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

/** @hime5 watashi-mcp.money-ledger.test.drizzled */
const drizzled = Layer.unwrap(d1.database.pipe(Effect.map(databaseOf)));

/** @hime5 watashi-mcp.money-ledger.test.money-layer */
const moneyLayer: Layer.Layer<Services> = Layer.mergeAll(services, drizzled);

/** @hime5 watashi-mcp.money-ledger.test.decodable */
type Decodable = Schema.ConstraintDecoder<unknown> & Schema.Constraint;

/** @hime5 watashi-mcp.money-ledger.test.args */
type Args = Readonly<Record<string, unknown>>;

/** @hime5 watashi-mcp.money-ledger.test.source */
type Source = (args: Args) => Effect.Effect<unknown>;

const decoded =
  <Target extends Decodable>(schema: Target) =>
  (source: Source) =>
  (args: Args): Effect.Effect<Target["Type"]> =>
    source(args).pipe(Effect.flatMap(Schema.decodeUnknownEffect(schema)), Effect.orDie);

/** @hime5 watashi-mcp.money-ledger.test.tool */
type Tool = Readonly<{ name: string; fixed: Args }>;

/** @hime5 watashi-mcp.money-ledger.test.called */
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

/** @hime5 watashi-mcp.money-ledger.test.call-result */
const CallResult = Schema.Struct({
  content: Schema.Array(Schema.Struct({ type: Schema.String, text: Schema.String })),
  isError: Schema.optionalKey(Schema.Boolean),
});

const decodeResult = Schema.decodeEffect(
  Schema.fromJsonString(Schema.Struct({ result: CallResult })),
);

/** @hime5 watashi-mcp.money-ledger.test.data-prefix */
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

/** @hime5 watashi-mcp.money-ledger.test.import */
const IMPORT: Tool = { name: "money_import", fixed: {} };

const importCsv: Source = valueOf(IMPORT);

/** @hime5 watashi-mcp.money-ledger.test.settings */
const SETTINGS = "money_settings";

const settings = (op: string): Source => valueOf({ name: SETTINGS, fixed: { op } });

const importCsvCall = call(IMPORT);

const { resetDatabase } = d1;

/** @hime5 watashi-mcp.money-ledger.test.card-columns */
const CARD_COLUMNS = {
  date: "利用日",
  description: ["利用店名・商品名"],
  amount: { kind: "signed", column: "利用金額", outflowPositive: true },
};

/** @hime5 watashi-mcp.money-ledger.test.byte-order-mark */
const BYTE_ORDER_MARK = "\u{FEFF}";

/** @hime5 watashi-mcp.money-ledger.test.card-csv */
const CARD_CSV = `${BYTE_ORDER_MARK}利用日,利用店名・商品名,利用金額
2026/10/03,CLOUDFLARE,"1,520"
2026/10/05,ＡＮＴＨＲＯＰＩＣ,"30,000"
2026/10/09,OPENROUTER INC,"1,500"
2026/10/12,fal.ai,"2,000"
2026/10/20,スーパーマーケット,"4,200"
2026/11/02,CLOUDFLARE,"1,600"
`;

/** @hime5 watashi-mcp.money-ledger.test.october-to-november */
const OCTOBER_TO_NOVEMBER = { from: "2026-10", to: "2026-11" };

/** @hime5 watashi-mcp.money-ledger.test.row-schema */
const RowSchema = Schema.Struct({
  id: Schema.Int,
  date: Schema.String,
  amount: Schema.Int,
  description: Schema.String,
  category: Schema.String,
  label: Schema.OptionFromNullOr(Schema.String),
  manual: Schema.Boolean,
});

/** @hime5 watashi-mcp.money-ledger.test.page-schema */
const PageSchema = Schema.Struct({
  transactions: Schema.Array(RowSchema),
  next: Schema.OptionFromNullOr(Schema.String),
});

const page = decoded(PageSchema);

/** @hime5 watashi-mcp.money-ledger.test.all-rows */
const allRows = page(read("transactions"))(OCTOBER_TO_NOVEMBER).pipe(
  Effect.map(({ transactions }) => transactions),
);

/** @hime5 watashi-mcp.money-ledger.test.imported-schema */
const ImportedSchema = Schema.Struct({
  importId: Schema.OptionFromNullOr(Schema.String),
  added: Schema.Int,
  duplicates: Schema.Int,
});

const imported = decoded(ImportedSchema);

/** @hime5 watashi-mcp.money-ledger.test.bank-csv */
const BANK_CSV = `"普通預金 入出金明細"
"口座番号","1234567"
年月日,お引出し,お預入れ,お取り扱い内容,メモ
2026/10/25,,"300,000",ｷﾕｳﾖ ｶﾌﾞｼｷｶﾞｲｼﾔｴｲ,
2026/10/27,"85,000",,ﾔﾁﾝ,10月分
2026/10/27,"85,000",,ﾔﾁﾝ,10月分
2026/11/10,"62,000",,ﾗｸﾃﾝｶ-ﾄﾞｻ-ﾋﾞｽ,
,,,"合計",
`;

/** @hime5 watashi-mcp.money-ledger.test.bank-header-row */
const BANK_HEADER_ROW = 3;

/** @hime5 watashi-mcp.money-ledger.test.bank-columns */
const BANK_COLUMNS = {
  date: "年月日",
  description: ["お取り扱い内容"],
  memo: "メモ",
  amount: { kind: "split", outflow: "お引出し", inflow: "お預入れ" },
};

/** @hime5 watashi-mcp.money-ledger.test.import-bank */
const importBank = imported(importCsv)({
  account: "bank",
  source: "bank.csv",
  csv: BANK_CSV,
  headerRow: BANK_HEADER_ROW,
  columns: BANK_COLUMNS,
});

/** @hime5 watashi-mcp.money-ledger.test.import-card */
const importCard = imported(importCsv)({
  account: "card",
  source: "card.csv",
  csv: CARD_CSV,
  columns: CARD_COLUMNS,
});

/** @hime5 watashi-mcp.money-ledger.test.set-up-accounts */
const setUpAccounts = Effect.gen(function* setUpAccounts() {
  yield* settings("account")({ id: "bank", name: "銀行", class: "current-asset" });
  yield* settings("account")({ id: "card", name: "カード", class: "current-liability" });
});

beforeEach(() => Effect.runPromise(resetDatabase));

/** @hime5 watashi-mcp.money-ledger.test.many */
const MANY = 150;

/** @hime5 watashi-mcp.money-ledger.test.start-number */
const START_NUMBER = 1;

/** @hime5 watashi-mcp.money-ledger.test.page-size */
const PAGE_SIZE = 100;

/** @hime5 watashi-mcp.money-ledger.test.bank-rows */
const BANK_ROWS = 4;

it.effect("銀行の CSV の前置きと合計行を飛ばし、同じ日の同じ行も 2 件として取り込む", () =>
  Effect.gen(function* bank() {
    yield* setUpAccounts;
    const result = yield* importBank;
    const rows = yield* allRows;

    expect(result).toMatchObject({ added: 4, duplicates: 0 });
    expect(
      pipe(
        rows,
        Arr.map(({ date, amount, description }) => ({ date, amount, description })),
      ),
    ).toStrictEqual([
      { date: "2026-11-10", amount: -62_000, description: "ラクテンカ-ドサ-ビス" },
      { date: "2026-10-27", amount: -85_000, description: "ヤチン" },
      { date: "2026-10-27", amount: -85_000, description: "ヤチン" },
      { date: "2026-10-25", amount: 300_000, description: "キユウヨ カブシキガイシヤエイ" },
    ]);
  }),
);

it.effect("同じ CSV をもう一度取り込んでも行を重ねない", () =>
  Effect.gen(function* again() {
    yield* setUpAccounts;
    yield* importBank;
    const second = yield* importBank;
    const rows = yield* allRows;

    expect(second).toStrictEqual({ importId: Option.none(), added: 0, duplicates: 4 });
    expect(rows).toHaveLength(BANK_ROWS);
  }),
);

it.effect("Cloudflare・Claude・OpenRouter・fal の支払いは全角でもインフラに入る", () =>
  Effect.gen(function* infrastructure() {
    yield* setUpAccounts;
    yield* importCard;
    const rows = yield* allRows;

    expect(
      pipe(
        rows,
        Arr.map(({ description, category, label }) => ({
          description,
          category,
          label: Option.getOrElse(label, () => "-"),
        })),
      ),
    ).toStrictEqual([
      { description: "CLOUDFLARE", category: "infrastructure", label: "Cloudflare" },
      { description: "スーパーマーケット", category: "other-expense", label: "-" },
      { description: "fal.ai", category: "infrastructure", label: "fal" },
      { description: "OPENROUTER INC", category: "infrastructure", label: "OpenRouter" },
      { description: "ANTHROPIC", category: "infrastructure", label: "Claude" },
      { description: "CLOUDFLARE", category: "infrastructure", label: "Cloudflare" },
    ]);
  }),
);

it.effect("読めない日付があれば、何も取り込まずに行の番号を返す", () =>
  Effect.gen(function* broken() {
    yield* setUpAccounts;
    const { isError, text } = yield* importCsvCall({
      account: "card",
      source: "broken.csv",
      csv: "利用日,利用店名・商品名,利用金額\n2026/10/03,A,100\n2026/13/01,B,200\n",
      columns: CARD_COLUMNS,
    });
    const rows = yield* allRows;

    expect(isError).toBe(true);
    expect(text).toContain("3 行目");
    expect(rows).toStrictEqual([]);
  }),
);

it.effect("引用符の閉じていない CSV は、何も取り込まずに行の番号を返す", () =>
  Effect.gen(function* unterminated() {
    yield* setUpAccounts;
    const { isError, text } = yield* importCsvCall({
      account: "card",
      source: "unterminated.csv",
      csv: '利用日,利用店名・商品名,利用金額\n2026/10/03,A,100\n2026/10/04,"B,200\n',
      columns: CARD_COLUMNS,
    });
    const rows = yield* allRows;

    expect(isError).toBe(true);
    expect(text).toContain("3 行目の CSV を読めません");
    expect(rows).toStrictEqual([]);
  }),
);

it.effect("無い口座には取り込まない", () =>
  Effect.gen(function* missing() {
    const { isError, text } = yield* importCsvCall({
      account: "nowhere",
      source: "card.csv",
      csv: CARD_CSV,
      columns: CARD_COLUMNS,
    });

    expect(isError).toBe(true);
    expect(text).toContain("op: account");
  }),
);

const manyRows = (): string =>
  pipe(
    Arr.range(START_NUMBER, MANY),
    Arr.map((day) => `2026/10/01,item ${day},${day}`),
    Arr.prepend("利用日,利用店名・商品名,利用金額"),
    Arr.join("\n"),
  );

it.effect("取引は 100 件ずつ、next を渡すと続きを返す", () =>
  Effect.gen(function* paging() {
    yield* setUpAccounts;
    yield* importCsv({
      account: "card",
      source: "many.csv",
      csv: manyRows(),
      columns: CARD_COLUMNS,
    });
    const first = yield* page(read("transactions"))(OCTOBER_TO_NOVEMBER);
    const second = yield* page(read("transactions"))({
      ...OCTOBER_TO_NOVEMBER,
      cursor: Option.getOrThrow(first.next),
    });
    const ids = pipe(
      [...first.transactions, ...second.transactions],
      Arr.map(({ id }) => id),
      Arr.dedupe,
    );

    expect({ first: first.transactions.length, second: second.transactions.length }).toStrictEqual({
      first: PAGE_SIZE,
      second: MANY - PAGE_SIZE,
    });
    expect(second.next).toStrictEqual(Option.none());
    expect(ids).toHaveLength(MANY);
  }),
);
