import { ownerAccess, queryService } from "@r_masseater/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { MemoDetailSchema } from "#/watashi/memo-detail.ts";

/** @stability experimental */
export class ReadMemo extends queryService<ReadMemo>()({
  access: ownerAccess(),
  args: { project: Schema.String, name: Schema.String },
  success: MemoDetailSchema,
  error: PortalFailed,
  ...FRESH,
}) {}
