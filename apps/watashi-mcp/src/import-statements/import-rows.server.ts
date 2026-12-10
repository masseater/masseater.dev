import type { BatchItem } from "drizzle-orm/batch";
import { Array as Arr, Option, pipe } from "effect";

import type { Build } from "#/db/index.server.ts";
import { decide, transactions } from "#/ledger/index.ts";
import type { Rule, Entry, Fingerprint } from "#/ledger/index.ts";

/** @hime5 watashi-mcp.import-statements.import-rows.ledger-entry */
export type LedgerEntry = Entry & Readonly<{ memo: Option.Option<string> }>;

/** @hime5 watashi-mcp.import-statements.import-rows.import-request */
export type ImportRequest = Readonly<{
  accountId: string;
  source: string;
  entries: readonly LedgerEntry[];
}>;

export type NewRow = typeof transactions.$inferInsert;

/** @hime5 watashi-mcp.import-statements.import-rows.prepared */
export type Prepared = Readonly<{
  importId: string;
  rules: readonly Rule[];
  request: ImportRequest;
}>;

/** @hime5 watashi-mcp.import-rows.server.columns-per-row */
const COLUMNS_PER_ROW = 11;

/** @hime5 watashi-mcp.import-rows.server.max-parameters */
const MAX_PARAMETERS = 100;

/** @hime5 watashi-mcp.import-rows.server.rows-per-insert */
export const ROWS_PER_INSERT = Math.floor(MAX_PARAMETERS / COLUMNS_PER_ROW);

export const rowOf = ({ importId, rules, request }: Prepared) => {
  const decideRow = decide(rules);
  return ([entry, print]: readonly [LedgerEntry, Fingerprint]): NewRow => {
    const { category, label } = decideRow({
      amount: entry.amount,
      normalized: print.normalized,
    });
    return {
      accountId: request.accountId,
      importId,
      date: entry.date,
      amount: entry.amount,
      description: entry.description,
      normalized: print.normalized,
      memo: Option.getOrNull(entry.memo),
      category,
      label: Option.getOrNull(label),
      manual: false,
      hash: print.hash,
    };
  };
};

export const insertsOf =
  (rows: readonly NewRow[]): Build<readonly BatchItem<"sqlite">[]> =>
  (db) =>
    pipe(
      rows,
      Arr.chunksOf(ROWS_PER_INSERT),
      Arr.map((chunk): BatchItem<"sqlite"> =>
        db
          .insert(transactions)
          .values([...chunk])
          .onConflictDoNothing({ target: transactions.hash }),
      ),
    );
