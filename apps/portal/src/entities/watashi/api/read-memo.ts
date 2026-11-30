import { Query } from "@effect/ui";
import { Schema } from "effect";

import { MemoDetailSchema } from "#/entities/watashi/model/memo-detail.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadMemo extends Query.Service<ReadMemo>()("watashi/ReadMemo", {
  args: { project: Schema.String, name: Schema.String },
  success: MemoDetailSchema,
  error: PortalFailed,
  ...FRESH,
}) {}
