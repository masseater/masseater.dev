import { toolCalls } from "@masseater.dev/mcp-tool-call";
import type { ToolRunner } from "@masseater.dev/mcp-tool-call";
import { Match } from "effect";

import type { ToolFailure } from "./tool-failure.ts";

export const describeFailure = Match.type<ToolFailure>().pipe(
  Match.tagsExhaustive({
    InvalidRecord: ({ message }) => ({ errorTag: "InvalidRecord", text: message }),
    MemoryNotFound: ({ project, memoryName }) => ({
      errorTag: "MemoryNotFound",
      text: `memory "${memoryName}" was not found in project "${project}". Pass description and content to create it.`,
    }),
    MemoryRestricted: ({ project, memoryName }) => ({
      errorTag: "MemoryRestricted",
      text: `memory "${memoryName}" in project "${project}" is restricted. Pass its group.`,
    }),
    RecordNotFound: ({ ref }) => ({
      errorTag: "RecordNotFound",
      text: `${ref} was not found. Use life_recall to find its ref.`,
    }),
    RevisionNotFound: ({ entity, entityId, rev }) => ({
      errorTag: "RevisionNotFound",
      text: `${entity}:${entityId} has no revision ${rev}. Read it with life_recall or memory_read to see its revisions.`,
    }),
    StorageFailed: ({ message }) => ({
      errorTag: "StorageFailed",
      text: `storage failed: ${message}`,
    }),
    UpstreamFailed: ({ service, message }) => ({
      errorTag: "UpstreamFailed",
      text: `${service} failed: ${message}`,
    }),
  }),
);

export type ToolRun<Services> = ToolRunner<ToolFailure, Services>;

export const { runToolIn } = toolCalls<ToolFailure>({
  describe: describeFailure,
});
