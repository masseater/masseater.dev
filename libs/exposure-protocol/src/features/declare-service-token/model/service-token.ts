/**
 * The one Access policy that lets a machine in without an identity: it names a single
 * service token and sits only on the Access apps of the MCP portal and its servers.
 */
export const MCP_SERVICE_TOKEN_POLICY = "MCP service token";

export const SERVICE_TOKEN_APP_TYPES: readonly string[] = ["mcp", "mcp_portal"];
