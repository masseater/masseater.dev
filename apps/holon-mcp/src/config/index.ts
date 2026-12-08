/** @hime5 holon-mcp.config.site-host */
export const SITE_HOST = "holon.masseater.dev";

/** @hime5 holon-mcp.config.mcp-path */
export const MCP_PATH = "/mcp";

/** @hime5 holon-mcp.config.mcp-url */
export const MCP_URL = `https://${SITE_HOST}${MCP_PATH}`;

/** @hime5 holon-mcp.config.server-name */
export const SERVER_NAME = "holon";

/** @hime5 holon-mcp.config.tool-call-dataset */
export const TOOL_CALL_DATASET = "masseater_dev_holon_tool_calls";
export type { AppEnv } from "./app-env.ts";
export type { ScheduleDefinition } from "./schedule-definition.ts";
export { SCHEDULES } from "./schedules.ts";
export { APP_NAME, PREFIX, requireAppPrefix } from "./app-name.ts";
