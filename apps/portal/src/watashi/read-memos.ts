import { ownerAccess, queryService } from "@r_masseater/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { MemoList } from "#/watashi/memo.ts";

/** @stability experimental */
export class ReadMemos extends queryService<ReadMemos>()({
  access: ownerAccess(),
  args: { project: Schema.optional(Schema.String), keyword: Schema.optional(Schema.String) },
  success: MemoList,
  error: PortalFailed,
  ...FRESH,
}) {}
