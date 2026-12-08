import { mcpWorker } from "@masseater.dev/mcp-tool-call";

import { MCP_PATH } from "#/config/index.ts";
import { serveMcp } from "#/mcp/index.ts";

export default mcpWorker({ routes: { [MCP_PATH]: serveMcp } });
