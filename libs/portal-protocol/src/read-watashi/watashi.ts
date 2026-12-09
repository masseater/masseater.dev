import type { PortalResult } from "#/result.ts";

/** @hime5 portal-protocol.watashi.portal-rpc */
export interface WatashiPortalRpc extends Rpc.WorkerEntrypointBranded {
  lifeRead: (input: unknown) => Promise<PortalResult>;
  memoryRead: (input: unknown) => Promise<PortalResult>;
  memoryWrite: (input: unknown) => Promise<PortalResult>;
  memoryProjects: () => Promise<PortalResult>;
  memoryViews: (input: unknown) => Promise<PortalResult>;
  profile: () => Promise<PortalResult>;
  conversationRead: (input: unknown) => Promise<PortalResult>;
}

/** @hime5 portal-protocol.watashi.portal-actor */
export const PORTAL_ACTOR = "portal";
