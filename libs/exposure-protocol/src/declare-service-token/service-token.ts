/** @hime5 exposure-protocol.service-token.mcp-service-token-policy */
export const MCP_SERVICE_TOKEN_POLICY = "mcp-portal-service-token";

export const mcpServiceTokenPolicy = (): typeof MCP_SERVICE_TOKEN_POLICY =>
  MCP_SERVICE_TOKEN_POLICY;

/** @hime5 exposure-protocol.service-token.service-token-app-types */
export const SERVICE_TOKEN_APP_TYPES: readonly string[] = ["mcp", "mcp_portal"];

export const serviceTokenAppTypes = (): typeof SERVICE_TOKEN_APP_TYPES => SERVICE_TOKEN_APP_TYPES;

/** @hime5 exposure-protocol.service-token.service-token-hosts */
export const SERVICE_TOKEN_HOSTS: readonly string[] = ["watashi.masseater.dev"];

export const serviceTokenHosts = (): typeof SERVICE_TOKEN_HOSTS => SERVICE_TOKEN_HOSTS;

/** @hime5 exposure-protocol.service-token.agent-credentials-bucket */
export const AGENT_CREDENTIALS_BUCKET = "masseater-dev-agent-credentials-japan";

export const agentCredentialsBucket = (): typeof AGENT_CREDENTIALS_BUCKET =>
  AGENT_CREDENTIALS_BUCKET;

/** @hime5 exposure-protocol.service-token.mcp-access-client-id-key */
export const MCP_ACCESS_CLIENT_ID_KEY = "mcp-access-client-id";

export const mcpAccessClientIdKey = (): typeof MCP_ACCESS_CLIENT_ID_KEY => MCP_ACCESS_CLIENT_ID_KEY;

/** @hime5 exposure-protocol.service-token.mcp-access-client-secret-key */
export const MCP_ACCESS_CLIENT_SECRET_KEY = "mcp-access-client-secret";

export const mcpAccessClientSecretKey = (): typeof MCP_ACCESS_CLIENT_SECRET_KEY =>
  MCP_ACCESS_CLIENT_SECRET_KEY;
