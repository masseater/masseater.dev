import { Query } from "@effect/ui";
import { Schema } from "effect";

import { MemoList } from "#/entities/watashi/model/memo.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadMemos extends Query.Service<ReadMemos>()("watashi/ReadMemos", {
  args: { project: Schema.optional(Schema.String), keyword: Schema.optional(Schema.String) },
  success: MemoList,
  error: PortalFailed,
  ...FRESH,
}) {}
