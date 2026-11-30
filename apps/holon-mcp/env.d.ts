import type {
  ClaudeRequestsRpc,
  ScheduleQueueRpc,
} from "@masseater.dev/exposure-protocol/claude-requests";

import type { WorkerEnv } from "./alchemy.run.ts";

type BoundEnv = Omit<WorkerEnv, "SCHEDULE_QUEUE" | "SUNDRIES_REQUESTS"> &
  Readonly<{
    SCHEDULE_QUEUE: Service<ScheduleQueueRpc>;
    SUNDRIES_REQUESTS: Service<ClaudeRequestsRpc>;
  }>;

declare module "cloudflare:workers" {
  namespace Cloudflare {
    interface Env extends BoundEnv {}
  }
}
