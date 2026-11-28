import type { env } from "cloudflare:workers";

export type PublisherEnv = Pick<typeof env, "CF_BEACON_TOKEN" | "DB" | "PAGES">;
