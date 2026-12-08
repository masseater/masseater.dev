import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH, MonthSchema } from "#/shared/config/index.ts";
import { Overview } from "#/shared/money/model/money.ts";

/** @stability experimental */
export class ReadMoney extends Query.Service<ReadMoney>()({
  args: { from: Schema.optional(MonthSchema), to: Schema.optional(MonthSchema) },
  success: Overview,
  error: PortalFailed,
  ...FRESH,
}) {}
