import type { ClaudeRoutineRpc } from "@masseater.dev/repositories/credential-broker";

import type { WorkerEnv } from "./alchemy.run.ts";

type BoundEnv = Omit<WorkerEnv, "CLAUDE_ROUTINE"> &
  Readonly<{ CLAUDE_ROUTINE: Service<ClaudeRoutineRpc> }>;

declare module "cloudflare:workers" {
  namespace Cloudflare {
    interface Env extends BoundEnv {}
  }
}
