import { Access, Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { MemoDetailSchema } from "#/watashi/memo-detail.ts";

/** @stability experimental */
export class ReadMemo extends Query.Service<ReadMemo>()({
  access: Access.owner,
  args: { project: Schema.String, name: Schema.String },
  success: MemoDetailSchema,
  error: PortalFailed,
  ...FRESH,
}) {}
