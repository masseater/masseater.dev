import type { PortalResult } from "#/result.ts";

/** @hime5 portal-protocol.slides.rpc */
export interface SlidesRpc extends Rpc.WorkerEntrypointBranded {
  search: (query: string, limit: number) => Promise<PortalResult>;
}
