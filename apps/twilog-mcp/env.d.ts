import type { AccessOAuthRpc } from "@masseater.dev/repositories/credential-broker";

import type { WorkerEnv } from "./alchemy.run.ts";

type BoundEnv = Omit<WorkerEnv, "ACCESS_OAUTH"> &
  Readonly<{ ACCESS_OAUTH: Service<AccessOAuthRpc> }>;

declare module "cloudflare:workers" {
  namespace Cloudflare {
    interface Env extends BoundEnv {}
  }
}
