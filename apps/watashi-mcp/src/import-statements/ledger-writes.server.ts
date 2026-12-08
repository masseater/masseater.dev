import { Effect, Option, pipe } from "effect";

import { InvalidRecord } from "#/api/index.ts";
import { parseCsv } from "#/import-statements/csv.ts";
import type { MoneyImport } from "#/ledger/index.ts";

import { importEntries, unmatchedIn } from "./import-store.server.ts";

/** @hime5 watashi-mcp.ledger-writes.server.default-header-row */
const DEFAULT_HEADER_ROW = 1;

/** @hime5 watashi-mcp.ledger-writes.server.default-source */
const DEFAULT_SOURCE = "csv";

/** @internal */
export const importCsv = Effect.fn("importCsv")(function* importCsv(input: MoneyImport) {
  const headerRow = pipe(
    Option.fromUndefinedOr(input.headerRow),
    Option.getOrElse(() => DEFAULT_HEADER_ROW),
  );
  const parsed = yield* pipe(
    parseCsv({ csv: input.csv, headerRow, columns: input.columns }),
    Effect.fromResult,
    Effect.mapError((message) => InvalidRecord.make({ message })),
  );
  const imported = yield* importEntries({
    accountId: input.account,
    source: input.source ?? DEFAULT_SOURCE,
    entries: parsed.rows,
  });
  const unmatched = yield* Option.match(Option.fromNullishOr(imported.importId), {
    onNone: () => Effect.succeed([]),
    onSome: unmatchedIn,
  });
  return {
    importId: imported.importId,
    unmatched,
    added: imported.added,
    duplicates: imported.duplicates,
    rows: parsed.rows.length,
    skippedLines: parsed.skipped,
  };
});
