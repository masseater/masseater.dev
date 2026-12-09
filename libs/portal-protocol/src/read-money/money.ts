import type { PortalResult } from "#/result.ts";

/** @hime5 portal-protocol.money.portal-rpc */
export interface MoneyPortalRpc extends Rpc.WorkerEntrypointBranded {
  read: (input: unknown) => Promise<PortalResult>;
}
