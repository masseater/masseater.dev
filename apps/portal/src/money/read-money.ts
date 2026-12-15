import { Access, Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH, MonthSchema } from "#/config/index.ts";
import { Overview } from "#/money/money.ts";

/** @stability experimental */
export class ReadMoney extends Query.Service<ReadMoney>()({
  access: Access.owner,
  args: { from: Schema.optional(MonthSchema), to: Schema.optional(MonthSchema) },
  success: Overview,
  error: PortalFailed,
  ...FRESH,
}) {}
