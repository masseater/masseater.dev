import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH, MonthSchema } from "#/shared/config/index.ts";
import { TransactionPage } from "#/shared/money/model/money.ts";

/** @stability experimental */
export class ReadTransactions extends Query.Service<ReadTransactions>()({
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
