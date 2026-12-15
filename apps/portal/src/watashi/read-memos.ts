import { Access, Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { MemoList } from "#/watashi/memo.ts";

/** @stability experimental */
export class ReadMemos extends Query.Service<ReadMemos>()({
  access: Access.owner,
  args: { project: Schema.optional(Schema.String), keyword: Schema.optional(Schema.String) },
  success: MemoList,
  error: PortalFailed,
  ...FRESH,
}) {}
