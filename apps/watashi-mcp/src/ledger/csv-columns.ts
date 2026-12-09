import { Array as Arr, Match, Option, Result, Schema, pipe } from "effect";

/** @hime5 watashi-mcp.ledger.csv-columns.signed-amount */
const SignedAmount = Schema.Struct({
  kind: Schema.Literal("signed"),
  column: Schema.NonEmptyString,
  outflowPositive: Schema.Boolean.annotate({
    description: "true when positive amounts are outflows, as on most card statements",
  }),
});

/** @hime5 watashi-mcp.ledger.csv-columns.split-amount */
const SplitAmount = Schema.Struct({
  kind: Schema.Literal("split"),
  outflow: Schema.NonEmptyString,
  inflow: Schema.NonEmptyString,
});

/** @hime5 watashi-mcp.ledger.csv-columns.description-columns */
const DescriptionColumns = Schema.NonEmptyArray(Schema.NonEmptyString).annotate({
  description: "Columns joined with spaces into the description",
});

/** @hime5 watashi-mcp.ledger.csv-columns.columns-schema */
export const ColumnsSchema = Schema.Struct({
  date: Schema.NonEmptyString,
  description: DescriptionColumns,
  memo: Schema.optionalKey(Schema.NonEmptyString),
  amount: Schema.Union([SignedAmount, SplitAmount]),
}).annotate({ description: "Column headings in the CSV" });

export type Columns = typeof ColumnsSchema.Type;

/** @hime5 watashi-mcp.ledger.csv-columns.amount-indexes */
export type AmountIndexes =
  | Readonly<{ kind: "signed"; index: number; outflowPositive: boolean }>
  | Readonly<{ kind: "split"; outflow: number; inflow: number }>;

/** @hime5 watashi-mcp.ledger.csv-columns.indexes */
export type Indexes = Readonly<{
  date: number;
  description: readonly number[];
  memo: Option.Option<number>;
  amount: AmountIndexes;
}>;

/** @hime5 watashi-mcp.ledger.csv-columns.lookup */
export type Lookup = (name: string) => Result.Result<number, string>;

const amountIndexes = (
  amount: Columns["amount"],
  lookup: Lookup,
): Result.Result<AmountIndexes, string> =>
  Match.value(amount).pipe(
    Match.discriminatorsExhaustive("kind")({
      signed: ({ column, outflowPositive }) =>
        pipe(
          lookup(column),
          Result.map((index): AmountIndexes => ({ kind: "signed", index, outflowPositive })),
        ),
      split: ({ outflow, inflow }) =>
        pipe(
          Result.all([lookup(outflow), lookup(inflow)]),
          Result.map(([out, into]): AmountIndexes => ({
            kind: "split",
            outflow: out,
            inflow: into,
          })),
        ),
    }),
  );

const memoIndex = (
  memo: Columns["memo"],
  lookup: Lookup,
): Result.Result<Option.Option<number>, string> =>
  Option.match(Option.fromUndefinedOr(memo), {
    onNone: () => Result.succeed(Option.none()),
    onSome: (name) => pipe(lookup(name), Result.map(Option.some)),
  });

export const indexesOf = ({
  columns,
  lookup,
}: Readonly<{ columns: Columns; lookup: Lookup }>): Result.Result<Indexes, string> =>
  Result.gen(function* indexes() {
    const date = yield* lookup(columns.date);
    const description = yield* Result.all(pipe(columns.description, Arr.map(lookup)));
    const memo = yield* memoIndex(columns.memo, lookup);
    const amount = yield* amountIndexes(columns.amount, lookup);
    return { date, description, memo, amount };
  });
