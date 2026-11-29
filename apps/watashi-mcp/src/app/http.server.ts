import { Array, Effect, Layer, pipe } from "effect";
import { HttpEffect, HttpRouter } from "effect/http";
import { securityHeaders } from "security-headers/http";

import {
  handleApiTokens,
  handleAuth,
  handleConversations,
  handleMemories,
  serveMcp,
} from "./mcp/index.server.ts";

type Method = HttpRouter.Route["method"];

type Serve = (request: Request) => Promise<Response>;

type Endpoint = Readonly<{ methods: readonly Method[]; path: `/${string}`; serve: Serve }>;

const ENDPOINTS: readonly Endpoint[] = [
  { methods: ["GET", "POST", "DELETE"], path: "/mcp", serve: serveMcp },
  { methods: ["GET", "POST"], path: "/api/auth/*", serve: handleAuth },
  { methods: ["GET"], path: "/.well-known/*", serve: handleAuth },
  { methods: ["GET", "PUT"], path: "/api/conversations", serve: handleConversations },
  { methods: ["*"], path: "/api/memories", serve: handleMemories },
  { methods: ["GET", "POST", "DELETE"], path: "/api/tokens", serve: handleApiTokens },
];

const routesOf = ({ methods, path, serve }: Endpoint): HttpRouter.Route[] => {
  const handler = Effect.orDie(HttpEffect.fromWebHandler(serve));
  return pipe(
    methods,
    Array.map((method) => HttpRouter.route(method, path, handler)),
  );
};

const ROUTES = pipe(ENDPOINTS, Array.flatMap(routesOf));

/** @stability experimental */
export const watashiHttp = Layer.mergeAll(HttpRouter.addAll(ROUTES), securityHeaders);
