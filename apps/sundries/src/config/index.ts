/** @hime5 sundries.config.site-host */
export const SITE_HOST = "sundries.masseater.dev";

/** @hime5 sundries.config.mcp-path */
export const MCP_PATH = "/mcp";

/** @hime5 sundries.config.mcp-url */
export const MCP_URL = `https://${SITE_HOST}${MCP_PATH}`;

/** @hime5 sundries.config.server-name */
export const SERVER_NAME = "sundries";

/** @hime5 sundries.config.tool-call-dataset */
export const TOOL_CALL_DATASET = "masseater_dev_sundries_tool_calls";
export type { AppEnv } from "./app-env.ts";
export { APP_NAME, PREFIX, requireAppPrefix } from "./app-name.ts";
