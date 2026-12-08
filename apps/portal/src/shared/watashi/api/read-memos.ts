import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";
import { MemoList } from "#/shared/watashi/model/memo.ts";

/** @stability experimental */
export class ReadMemos extends Query.Service<ReadMemos>()({
  args: { project: Schema.optional(Schema.String), keyword: Schema.optional(Schema.String) },
  success: MemoList,
  error: PortalFailed,
  ...FRESH,
}) {}
