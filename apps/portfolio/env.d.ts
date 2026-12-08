import type { WebEnv } from "./src/web-stack.ts";

declare module "cloudflare:workers" {
  namespace Cloudflare {
    interface Env extends WebEnv {}
  }
}
