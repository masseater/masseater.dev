import { mcpWorker } from "@masseater.dev/mcp-tool-call";

import { MCP_PATH } from "#/config/index.ts";
import type { AppEnv } from "#/config/index.ts";
import { serveMcp } from "#/mcp/index.ts";

export { Slides } from "./slides.ts";

export default mcpWorker({ routes: { [MCP_PATH]: serveMcp } }) satisfies ExportedHandler<AppEnv>;
