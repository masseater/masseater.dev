import type { env } from "cloudflare:workers";

export type PublisherEnv = Pick<typeof env, "DB" | "PAGES" | "WEB">;
