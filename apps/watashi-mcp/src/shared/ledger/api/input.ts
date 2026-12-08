import type { StandardSchemaWithJSON } from "@modelcontextprotocol/server";
import { Schema, String as Str, pipe } from "effect";

import { AccountClassSchema } from "#/shared/ledger/model/accounts.ts";
import { CategoryChoiceSchema, CategorySchema } from "#/shared/ledger/model/categories.ts";
import { ColumnsSchema } from "#/shared/ledger/model/csv-columns.ts";
import { MONTH, isCalendarDay } from "#/shared/lib/index.ts";

type InputSchema = Schema.ConstraintDecoder<unknown> & Schema.Constraint;

/** @hime5 watashi-mcp.input.cursor */
const CURSOR = /^\d{4}-\d{2}-\d{2}\|[1-9]\d{0,14}$/u;

/** @hime5 watashi-mcp.input.day-length */
const DAY_LENGTH = 10;

/** @hime5 watashi-mcp.input.account-id */
const ACCOUNT_ID = /^[a-z0-9][a-z0-9-]*$/u;

/** @hime5 watashi-mcp.input.first-line */
const FIRST_LINE = 1;

/** @hime5 watashi-mcp.input.first-id */
const FIRST_ID = 1;

const AccountId = Schema.String.check(Schema.isPattern(ACCOUNT_ID)).annotate({
  description: "Such as smbc or rakuten-card",
});

const Month = Schema.String.check(Schema.isPattern(MONTH)).annotate({
  description: "YYYY-MM",
});

const Day = Schema.String.check(
  Schema.makeFilter(
    (text: string) => isCalendarDay(text) || `"${text}" is not a day in YYYY-MM-DD`,
  ),
).annotate({ description: "YYYY-MM-DD" });

const isCursor = (text: string): boolean =>
  CURSOR.test(text) && isCalendarDay(pipe(text, Str.takeLeft(DAY_LENGTH)));

const Cursor = Schema.String.check(
  Schema.makeFilter(
    (text: string) => isCursor(text) || "cursor must be next from the previous page",
  ),
).annotate({ description: "next from the previous page" });

const Yen = Schema.Int;

const Label = Schema.NonEmptyString.annotate({
  description: "Breakdown under the category, such as Cloudflare",
});

const LineNumber = Schema.Int.check(Schema.isGreaterThanOrEqualTo(FIRST_LINE));

const TransactionId = Schema.Int.check(Schema.isGreaterThanOrEqualTo(FIRST_ID));

/** @hime5 watashi-mcp.input.ordered */
const ordered = Schema.makeFilter(
  ({ from, to = from }: Readonly<{ from: string; to?: string }>) =>
    from <= to || "to must be the same month as from or later",
);

/** @hime5 watashi-mcp.input.period-fields */
const PERIOD_FIELDS = {
  from: Month,
  to: Month,
};

const UpsertAccountInputSchema = Schema.Struct({
  id: AccountId,
  name: Schema.NonEmptyString,
  class: AccountClassSchema.annotate({
    description:
      "bank and cash: current-asset, investments: fixed-asset, credit cards: current-liability, loans: fixed-liability",
  }),
});

const ImportCsvInputSchema = Schema.Struct({
  account: AccountId,
  csv: Schema.NonEmptyString,
  headerRow: Schema.optionalKey(
    LineNumber.annotate({ description: "1-based line of the column headings. Default 1" }),
  ),
  columns: ColumnsSchema,
});

const RecordBalanceInputSchema = Schema.Struct({
  account: AccountId,
  date: Day.annotate({ description: "The balance is as of the end of this day" }),
  balance: Yen.annotate({ description: "Liability accounts: the amount owed, positive" }),
});

const SetCategoryInputSchema = Schema.Struct({
  transactionId: TransactionId,
  category: CategoryChoiceSchema.annotate({
    description: "auto returns the transaction to the rules",
  }),
  label: Schema.optionalKey(Label),
});

const SetRuleInputSchema = Schema.Struct({
  pattern: Schema.NonEmptyString.annotate({
    description: "Text in the description to match, ignoring width and case",
  }),
  category: CategorySchema,
  label: Schema.optionalKey(Label),
});

const DeleteRuleInputSchema = Schema.Struct({ pattern: Schema.NonEmptyString });

/** @hime5 watashi-mcp.input.list-transactions-fields */
const ListTransactionsFields = {
  ...PERIOD_FIELDS,
  account: Schema.optionalKey(AccountId),
  category: Schema.optionalKey(CategorySchema),
  cursor: Schema.optionalKey(Cursor),
};

const BalanceSheetInputSchema = Schema.Struct({
  asOf: Day,
});

const literal = <Name extends string>(name: Name, description: string): Schema.Literal<Name> =>
  Schema.Literal(name).annotate({ description });

const MoneySettingsInputSchema = Schema.Union([
  Schema.Struct({
    op: literal("account", "Create or edit an account. Do this before recording to it"),
    ...UpsertAccountInputSchema.fields,
  }),
  Schema.Struct({
    op: literal("balance", "Record an account balance on a day"),
    ...RecordBalanceInputSchema.fields,
  }),
  Schema.Struct({
    op: literal("category", "Set one transaction's category by hand; rules no longer change it"),
    ...SetCategoryInputSchema.fields,
  }),
  Schema.Struct({
    op: literal("rule", "Add or replace a category rule and reapply rules. Later rules win"),
    ...SetRuleInputSchema.fields,
  }),
  Schema.Struct({
    op: literal("delete_rule", "Delete a rule you added and reapply rules"),
    ...DeleteRuleInputSchema.fields,
  }),
]);

const MoneyReportInputSchema = Schema.Struct({
  view: Schema.Literals(["monthly", "flow", "balance_sheet"]).annotate({
    description:
      "monthly: income, spending and net per month. flow: Sankey nodes and links from income to spending. balance_sheet: balances at the end of the last month",
  }),
  from: Month.annotate({ description: "First month, YYYY-MM" }),
  to: Schema.optionalKey(Month.annotate({ description: "Last month, YYYY-MM. Default: from" })),
}).check(ordered);

const MoneyImportInputSchema = Schema.Struct({
  ...ImportCsvInputSchema.fields,
  source: Schema.optionalKey(
    Schema.NonEmptyString.annotate({ description: "Such as the file name. Default: csv" }),
  ),
});

const MoneyReadInputSchema = Schema.Union([
  Schema.Struct({ view: literal("settings", "Accounts, categories and category rules") }),
  Schema.Struct({
    view: literal("transactions", "Transactions, newest first, 100 per page"),
    ...ListTransactionsFields,
  }).check(ordered),
  Schema.Struct({
    view: literal("flow", "Sankey nodes and links from income to spending, without transfers"),
    ...PERIOD_FIELDS,
  }).check(ordered),
  Schema.Struct({
    view: literal("monthly", "Income, spending and net per month, without transfers"),
    ...PERIOD_FIELDS,
  }).check(ordered),
  Schema.Struct({
    view: literal("balance_sheet", "Balance sheet at the end of asOf, per account"),
    ...BalanceSheetInputSchema.fields,
  }),
]);

const standard = <Target extends InputSchema>(
  schema: Target,
): StandardSchemaWithJSON<Target["Encoded"], Target["Type"]> & Target =>
  pipe(schema, Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);

export const MoneySettingsInput = standard(MoneySettingsInputSchema);

export const MoneyReportInput = standard(MoneyReportInputSchema);

export const MoneyImportInput = standard(MoneyImportInputSchema);

export const MoneyReadInput = standard(MoneyReadInputSchema);

export type MoneySettings = typeof MoneySettingsInputSchema.Type;

export type MoneyReport = typeof MoneyReportInputSchema.Type;

export type MoneyRead = typeof MoneyReadInputSchema.Type;

export type MoneyImport = typeof MoneyImportInputSchema.Type;
