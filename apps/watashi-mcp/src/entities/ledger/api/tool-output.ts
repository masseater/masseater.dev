import { Schema } from "effect";

const Body = Schema.Record(Schema.String, Schema.Unknown);

const Bodies = Schema.Array(Body);

const Unmatched = Schema.Struct({
  id: Schema.Int,
  date: Schema.String,
  amount: Schema.Int,
  description: Schema.String,
});

const Unmatcheds = Schema.Array(Unmatched);

const Lines = Schema.Array(Schema.Int);

export const MoneyReportOutput = Schema.Struct({
  view: Schema.String,
  months: Schema.optionalKey(Bodies),
  flow: Schema.optionalKey(Body),
  balanceSheet: Schema.optionalKey(Body),
});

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

export const MoneySettingsOutput = Schema.Struct({
  op: Schema.String,
  saved: Schema.Unknown,
});
