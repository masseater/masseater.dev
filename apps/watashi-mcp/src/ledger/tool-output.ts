import { Schema } from "effect";

/** @hime5 watashi-mcp.ledger.tool-output.body */
const Body = Schema.Record(Schema.String, Schema.Unknown);

/** @hime5 watashi-mcp.ledger.tool-output.bodies */
const Bodies = Schema.Array(Body);

/** @hime5 watashi-mcp.ledger.tool-output.unmatched */
const Unmatched = Schema.Struct({
  id: Schema.Int,
  date: Schema.String,
  amount: Schema.Int,
  description: Schema.String,
});

/** @hime5 watashi-mcp.ledger.tool-output.unmatcheds */
const Unmatcheds = Schema.Array(Unmatched);

/** @hime5 watashi-mcp.ledger.tool-output.lines */
const Lines = Schema.Array(Schema.Int);

/** @hime5 watashi-mcp.ledger.tool-output.money-report-output */
export const MoneyReportOutput = Schema.Struct({
  view: Schema.String,
  months: Schema.optionalKey(Bodies),
  flow: Schema.optionalKey(Body),
  balanceSheet: Schema.optionalKey(Body),
});

/** @hime5 watashi-mcp.ledger.tool-output.money-import-output */
export const MoneyImportOutput = Schema.Struct({
  importId: Schema.NullOr(Schema.String),
  added: Schema.Int,
  duplicates: Schema.Int,
  rows: Schema.Int,
  skippedLines: Lines,
  unmatched: Unmatcheds.annotate({
    description:
      "Imported rows that no rule matched, so they fell back to other-income or other-expense. Add a rule with money_settings",
  }),
});

/** @hime5 watashi-mcp.ledger.tool-output.money-settings-output */
export const MoneySettingsOutput = Schema.Struct({
  op: Schema.String,
  saved: Schema.Unknown,
});
