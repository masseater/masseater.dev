import { Schema } from "effect";

/** @hime5 exposure-protocol.exposure-ledger.ledger.ledger-entry */
export const LedgerEntry = Schema.Struct({
  kind: Schema.Literals(["host", "worker", "repository"]),
  key: Schema.String,
});

/** @hime5 exposure-protocol.exposure-ledger.ledger */
export const Ledger = Schema.Struct({ entries: Schema.Array(LedgerEntry) });

export const ledgerSchema = (): typeof Ledger => Ledger;

/** @hime5 exposure-protocol.exposure-ledger.ledger.report */
export const Report = Schema.Struct({
  findings: Schema.Array(Schema.Struct({ fingerprint: Schema.String, line: Schema.String })),
});

export const reportSchema = (): typeof Report => Report;

/** @hime5 exposure-protocol.exposure-ledger.ledger.report-outcome */
export const ReportOutcome = Schema.Struct({ notified: Schema.Boolean });

export const reportOutcomeSchema = (): typeof ReportOutcome => ReportOutcome;
