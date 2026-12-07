import type {
  CredentialStatusRpc,
  MoneyPortalRpc,
  SchedulesRpc,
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
  | "SCHEDULES"
  | "MCP_ACCESS_CLIENT_ID"
  | "MCP_ACCESS_CLIENT_SECRET"
> &
  Readonly<{
    PERSONAL: Fetcher;
    WATASHI: Service<WatashiPortalRpc>;
    MONEY: Service<MoneyPortalRpc>;
    SLIDES: Service<SlidesRpc>;
    CREDENTIALS: Service<CredentialStatusRpc>;
    SCHEDULES: Service<SchedulesRpc>;
    MCP_ACCESS_CLIENT_ID: SecretsStoreSecret;
    MCP_ACCESS_CLIENT_SECRET: SecretsStoreSecret;
  }>;

declare module "cloudflare:workers" {
  namespace Cloudflare {
    interface Env extends BoundEnv {}
  }
}
