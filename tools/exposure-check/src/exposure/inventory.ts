/** @hime5 exposure-check.inventory.access-policy */
export type AccessPolicy = Readonly<{
  name: string;
  decision: string;
  include: readonly string[];
}>;

/** @hime5 exposure-check.inventory.access-app */
export type AccessApp = Readonly<{
  name: string;
  type: string;
  destinations: readonly string[];
  publicPaths: readonly string[];
  policies: readonly AccessPolicy[];
  oauth: boolean;
}>;

/** @hime5 exposure-check.inventory.worker-script */
export type WorkerScript = Readonly<{
  name: string;
  workersDev: boolean;
  previews: boolean;
  storage: readonly string[];
  tags: readonly string[];
}>;

export const storageKey =
  (type: string) =>
  (id: string): string =>
    `${type}:${id}`;

/** @hime5 exposure-check.inventory.r2-binding */
export const R2_BINDING = "r2_bucket";

/** @hime5 exposure-check.inventory.custom-domain */
export type CustomDomain = Readonly<{ hostname: string; service: string }>;

/** @hime5 exposure-check.inventory.worker-route */
export type WorkerRoute = Readonly<{ pattern: string; script: string }>;

/** @hime5 exposure-check.inventory.bucket */
export type Bucket = Readonly<{ name: string; devUrl: boolean; customDomains: readonly string[] }>;

/** @hime5 exposure-check.inventory.dns-record */
export type DnsRecord = Readonly<{ name: string; type: string; content: string; proxied: boolean }>;

/** @hime5 exposure-check.inventory.mcp-server */
export type McpServer = Readonly<{ name: string; url: string }>;

/** @hime5 exposure-check.inventory.pages-project */
export type PagesProject = Readonly<{ name: string; domains: readonly string[] }>;

/** @hime5 exposure-check.inventory.repository */
export type Repository = Readonly<{ id: string; name: string; private: boolean }>;

/** @hime5 exposure-check.inventory.inventory */
export type Inventory = Readonly<{
  zones: readonly string[];
  workersSubdomain: string;
  apps: readonly AccessApp[];
  scripts: readonly WorkerScript[];
  domains: readonly CustomDomain[];
  routes: readonly WorkerRoute[];
  buckets: readonly Bucket[];
  records: readonly DnsRecord[];
  mcpServers: readonly McpServer[];
  pages: readonly PagesProject[];
  repositories: readonly Repository[];
}>;
