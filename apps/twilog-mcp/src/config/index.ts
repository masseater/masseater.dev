/** @hime5 twilog-mcp.config.site-host */
export const SITE_HOST = "twilog.masseater.dev";

/** @hime5 twilog-mcp.config.mcp-path */
export const MCP_PATH = "/mcp";

/** @hime5 twilog-mcp.config.mcp-url */
export const MCP_URL = `https://${SITE_HOST}${MCP_PATH}`;

/** @hime5 twilog-mcp.config.server-name */
export const SERVER_NAME = "twilog";

/** @hime5 twilog-mcp.config.tool-call-dataset */
export const TOOL_CALL_DATASET = "masseater_dev_twilog_tool_calls";
export type { AppEnv } from "./app-env.ts";
export { APP_NAME, PREFIX, requireAppPrefix } from "./app-name.ts";
