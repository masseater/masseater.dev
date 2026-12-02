import type { TelemetryEnv } from "./alchemy.run.ts";

declare module "cloudflare:workers" {
  namespace Cloudflare {
    interface Env extends TelemetryEnv {}
  }
}
