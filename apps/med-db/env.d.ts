import type { PublisherEnv, WebEnv } from "./alchemy.run.ts";

declare module "cloudflare:workers" {
  namespace Cloudflare {
    interface Env extends WebEnv, PublisherEnv {}
  }
}
