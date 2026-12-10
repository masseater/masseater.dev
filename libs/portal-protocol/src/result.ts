/** @hime5 portal-protocol.result.portal-result */
export type PortalResult =
  | Readonly<{ status: "ok"; body: unknown }>
  | Readonly<{ status: "failed"; errorTag: string; text: string }>;
