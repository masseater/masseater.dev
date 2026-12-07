import type { WebEnv } from "./src/app/web-stack.ts";

declare module "cloudflare:workers" {
  namespace Cloudflare {
    interface Env extends WebEnv {}
  }
}
