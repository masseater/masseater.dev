import type {
  ClaudeRequest,
  ClaudeRequestsRpc,
} from "@masseater.dev/exposure-protocol/claude-requests";
import { WorkerEntrypoint } from "cloudflare:workers";

export class ClaudeRequests extends WorkerEntrypoint implements ClaudeRequestsRpc {
  public send(request: ClaudeRequest): Promise<Readonly<{ id: number; woke: string }>> {
    return this.env.SUNDRIES_REQUESTS.send(request);
  }
}
