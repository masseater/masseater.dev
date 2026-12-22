import type { failedAt } from "@masseater.dev/mcp-tool-call";

import type { RevisionNotFound, StorageFailed } from "#/db/index.ts";

import type { InvalidRecord } from "./invalid-record.ts";
import type { MemoryNotFound } from "./memory-not-found.ts";
import type { MemoryRestricted } from "./memory-restricted.ts";
import type { RecordNotFound } from "./record-not-found.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 watashi-mcp.api.tool-failure.tool-failure */
export type ToolFailure =
  | InvalidRecord
  | MemoryNotFound
  | MemoryRestricted
  | RecordNotFound
  | RevisionNotFound
  | StorageFailed
  | UpstreamFailed;

export type StoreFailure = Exclude<ToolFailure, UpstreamFailed>;
