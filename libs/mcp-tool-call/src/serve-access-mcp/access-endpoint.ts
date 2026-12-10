import type { McpServerFactory } from "@modelcontextprotocol/server";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Effect, Logger } from "effect";

import { accessVerifierOf, verifyAccess } from "#/access.ts";
import { meteredMcpHandler } from "#/tool-call/index.ts";

/** @hime5 mcp-tool-call.access-endpoint.access-mcp */
export type AccessMcp = Readonly<{
  teamDomain: string;
  audience: string;
  register: McpServerFactory;
  dataset: AnalyticsEngineDataset;
}>;

/** @hime5 mcp-tool-call.access-endpoint.forbidden */
const FORBIDDEN = 403;

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

const accessMcpEndpoint = ({ teamDomain, audience, register, dataset }: AccessMcp) => {
  const verifier = accessVerifierOf(teamDomain, audience);
  const serve = meteredMcpHandler(dataset)(register);
  return (request: Request): Promise<Response> =>
    runLogged(
      verifyAccess(request, verifier).pipe(
        Effect.flatMap((claims) => Effect.promise(() => serve(request, claims))),
        Effect.catchTag("AccessDenied", ({ reason }) =>
          Effect.logWarning("access denied").pipe(
            Effect.annotateLogs({ event: "access_denied", reason }),
            Effect.as(new Response("Forbidden", { status: FORBIDDEN })),
          ),
        ),
      ),
    );
};

export const accessMcpRoute = <Env extends object>(
  configOf: (env: Env) => AccessMcp,
): ((env: Env) => (request: Request) => Promise<Response>) => {
  const endpoints = new WeakMap<Env, (request: Request) => Promise<Response>>();
  return (env) => endpoints.getOrInsertComputed(env, (found) => accessMcpEndpoint(configOf(found)));
};
