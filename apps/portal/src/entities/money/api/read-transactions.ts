import { Query } from "@effect/ui";
import { Schema } from "effect";

import { TransactionPage } from "#/entities/money/model/money.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH, MonthSchema } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadTransactions extends Query.Service<ReadTransactions>()("money/ReadTransactions", {
  args: {
    from: MonthSchema,
    to: MonthSchema,
    cursor: Schema.optional(Schema.String),
    account: Schema.optional(Schema.String),
    category: Schema.optional(Schema.String),
  },
  success: TransactionPage,
  error: PortalFailed,
  ...FRESH,
}) {}
