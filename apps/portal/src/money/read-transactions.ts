import { Access, Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH, MonthSchema } from "#/config/index.ts";
import { TransactionPage } from "#/money/money.ts";

/** @stability experimental */
export class ReadTransactions extends Query.Service<ReadTransactions>()({
  access: Access.owner,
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
