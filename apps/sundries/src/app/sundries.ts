import { mcpWorker } from "@masseater.dev/mcp-tool-call";

import { serveMcp } from "#/app/mcp/index.ts";
import { MCP_PATH } from "#/shared/config/index.ts";
import type { AppEnv } from "#/shared/config/index.ts";

export { ClaudeRequests } from "./claude-requests.ts";
export { ScheduleQueue } from "./schedule-queue.ts";
export { Slides } from "./slides.ts";

export default mcpWorker({ routes: { [MCP_PATH]: serveMcp } }) satisfies ExportedHandler<AppEnv>;
