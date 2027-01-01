import type {
  ClaudeRoutineRpc,
  CredentialStatusRpc,
  MoneyPortalRpc,
  SlidesRpc,
  WatashiPortalRpc,
} from "@masseater.dev/portal-protocol";

import type { WebEnv } from "./alchemy.run.ts";

type BoundEnv = Omit<
  WebEnv,
  | "PERSONAL"
  | "WATASHI"
  | "MONEY"
  | "SLIDES"
  | "CREDENTIALS"
  | "CLAUDE_ROUTINE"
  | "MCP_ACCESS_CLIENT_ID"
  | "MCP_ACCESS_CLIENT_SECRET"
> &
  Readonly<{
    PERSONAL: Fetcher;
    WATASHI: Service<WatashiPortalRpc>;
    MONEY: Service<MoneyPortalRpc>;
    SLIDES: Service<SlidesRpc>;
    CREDENTIALS: Service<CredentialStatusRpc>;
    CLAUDE_ROUTINE: Service<ClaudeRoutineRpc>;
    MCP_ACCESS_CLIENT_ID: SecretsStoreSecret;
    MCP_ACCESS_CLIENT_SECRET: SecretsStoreSecret;
  }>;

declare module "cloudflare:workers" {
  namespace Cloudflare {
    interface Env extends BoundEnv {}
  }
}
