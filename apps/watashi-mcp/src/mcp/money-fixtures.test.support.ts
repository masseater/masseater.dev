import { Array as Arr, Effect, Option, Schema, pipe } from "effect";

import { decoded, importCsv, read, settings } from "./money-client.test.support.ts";

export type Row = typeof RowSchema.Type;

/** @hime5 watashi-mcp.mcp.money-fixtures.test.support.row-schema */
const RowSchema = Schema.Struct({
  id: Schema.Int,
  date: Schema.String,
  amount: Schema.Int,
  description: Schema.String,
  category: Schema.String,
  label: Schema.OptionFromNullOr(Schema.String),
  manual: Schema.Boolean,
});

/** @hime5 watashi-mcp.mcp.money-fixtures.test.support.page-schema */
const PageSchema = Schema.Struct({
  transactions: Schema.Array(RowSchema),
  next: Schema.OptionFromNullOr(Schema.String),
});

/** @hime5 watashi-mcp.mcp.money-fixtures.test.support.imported-schema */
const ImportedSchema = Schema.Struct({
  importId: Schema.OptionFromNullOr(Schema.String),
  added: Schema.Int,
  duplicates: Schema.Int,
});

/** @hime5 watashi-mcp.money-fixtures.test.support.bank-csv */
const BANK_CSV = `"普通預金 入出金明細"
"口座番号","1234567"
年月日,お引出し,お預入れ,お取り扱い内容,メモ
2026/10/25,,"300,000",ｷﾕｳﾖ ｶﾌﾞｼｷｶﾞｲｼﾔｴｲ,
2026/10/27,"85,000",,ﾔﾁﾝ,10月分
2026/10/27,"85,000",,ﾔﾁﾝ,10月分
2026/11/10,"62,000",,ﾗｸﾃﾝｶ-ﾄﾞｻ-ﾋﾞｽ,
,,,"合計",
`;

/** @hime5 watashi-mcp.money-fixtures.test.support.byte-order-mark */
const BYTE_ORDER_MARK = "\u{FEFF}";

/** @hime5 watashi-mcp.money-fixtures.test.support.card-csv */
export const CARD_CSV = `${BYTE_ORDER_MARK}利用日,利用店名・商品名,利用金額
2026/10/03,CLOUDFLARE,"1,520"
2026/10/05,ＡＮＴＨＲＯＰＩＣ,"30,000"
2026/10/09,OPENROUTER INC,"1,500"
2026/10/12,fal.ai,"2,000"
2026/10/20,スーパーマーケット,"4,200"
2026/11/02,CLOUDFLARE,"1,600"
`;

/** @hime5 watashi-mcp.money-fixtures.test.support.bank-columns */
const BANK_COLUMNS = {
  date: "年月日",
  description: ["お取り扱い内容"],
  memo: "メモ",
  amount: { kind: "split", outflow: "お引出し", inflow: "お預入れ" },
};

/** @hime5 watashi-mcp.money-fixtures.test.support.card-columns */
export const CARD_COLUMNS = {
  date: "利用日",
  description: ["利用店名・商品名"],
  amount: { kind: "signed", column: "利用金額", outflowPositive: true },
};

/** @hime5 watashi-mcp.money-fixtures.test.support.october-to-november */
export const OCTOBER_TO_NOVEMBER = { from: "2026-10", to: "2026-11" };

/** @hime5 watashi-mcp.money-fixtures.test.support.bank-header-row */
const BANK_HEADER_ROW = 3;

const imported = decoded(ImportedSchema);

export const page = decoded(PageSchema);

/** @hime5 watashi-mcp.money-fixtures.test.support.set-up-accounts */
export const setUpAccounts = Effect.gen(function* setUpAccounts() {
  yield* settings("account")({ id: "bank", name: "銀行", class: "current-asset" });
  yield* settings("account")({ id: "card", name: "カード", class: "current-liability" });
});

/** @hime5 watashi-mcp.money-fixtures.test.support.import-bank */
export const importBank = imported(importCsv)({
  account: "bank",
  source: "bank.csv",
  csv: BANK_CSV,
  headerRow: BANK_HEADER_ROW,
  columns: BANK_COLUMNS,
});

/** @hime5 watashi-mcp.money-fixtures.test.support.import-card */
export const importCard = imported(importCsv)({
  account: "card",
  source: "card.csv",
  csv: CARD_CSV,
  columns: CARD_COLUMNS,
});

/** @hime5 watashi-mcp.money-fixtures.test.support.all-rows */
export const allRows = page(read("transactions"))(OCTOBER_TO_NOVEMBER).pipe(
  Effect.map(({ transactions }) => transactions),
);

export const rowOf =
  (description: string) =>
  (rows: readonly Row[]): Row =>
    pipe(
      rows,
      Arr.findFirst((row) => row.description === description),
      Option.getOrThrow,
    );
