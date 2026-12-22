import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { toolCalls } from "@masseater.dev/mcp-tool-call";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

export const { runToolIn, runTool } = toolCalls<UpstreamFailed>({
  describe: ({ service, message }) => ({
    errorTag: "UpstreamFailed",
    text: `${service} failed: ${message}`,
  }),
});
