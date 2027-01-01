import type {
  ClaudeRoutineRpc,
  CredentialStatusRpc,
  MoneyPortalRpc,
  SlidesRpc,
  WatashiPortalRpc,
} from "@masseater.dev/portal-protocol";
import { env } from "cloudflare:workers";
import { Context, Layer } from "effect";

import { PERSONAL_ORIGIN } from "#/config/index.ts";

export type Methods<Entrypoint> = Readonly<Omit<Entrypoint, keyof Rpc.WorkerEntrypointBranded>>;

/** @hime5 portal.api.bindings.upstream-bindings */
export type UpstreamBindings = Readonly<{
  PERSONAL: Readonly<{ fetch: (input: string) => Promise<Response> }>;
  WATASHI: Methods<WatashiPortalRpc>;
  MONEY: Methods<MoneyPortalRpc>;
  SLIDES: Methods<SlidesRpc>;
  CREDENTIALS: Methods<CredentialStatusRpc>;
  CLAUDE_ROUTINE: Methods<ClaudeRoutineRpc>;
  MCP_ACCESS_CLIENT_ID: SecretsStoreSecret;
  MCP_ACCESS_CLIENT_SECRET: SecretsStoreSecret;
}>;

export class Upstreams extends Context.Service<Upstreams, UpstreamBindings>()(
  "portal/api/bindings.server/Upstreams",
) {}

export const personal =
  (path: string) =>
  ({ PERSONAL }: UpstreamBindings): Promise<Response> =>
    PERSONAL.fetch(`${PERSONAL_ORIGIN}${path}`);

/** @hime5 portal.bindings.server.upstreams-layer */
export const upstreamsLayer: Layer.Layer<Upstreams> = Layer.sync(
  Upstreams,
  (): UpstreamBindings => env,
);
