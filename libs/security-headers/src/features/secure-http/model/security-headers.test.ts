import { expect, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";

import { securityHeaders } from "./security-headers.ts";

const OWN_POLICY = "default-src 'self'";

const OWN = HttpServerResponse.setHeader(
  HttpServerResponse.text("own"),
  "content-security-policy",
  OWN_POLICY,
);

const routes = Layer.mergeAll(
  HttpRouter.add("GET", "/plain", HttpServerResponse.text("plain")),
  HttpRouter.add("GET", "/own", OWN),
  securityHeaders,
);

const openHandler = Effect.sync(() => HttpRouter.toWebHandler(routes, { disableLogger: true }));

const headersOf = (path: string): Effect.Effect<Headers> =>
  Effect.acquireUseRelease(
    openHandler,
    ({ handler }) =>
      Effect.promise(() => handler(new Request(`http://localhost${path}`))).pipe(
        Effect.map((response) => response.headers),
      ),
    ({ dispose }) => Effect.promise(dispose),
  );

it.effect("すべてのルートの応答にサーバーのセキュリティヘッダーを付ける", () =>
  Effect.gen(function* plain() {
    const headers = yield* headersOf("/plain");
    expect(headers.get("x-frame-options")).toBe("DENY");
    expect(headers.get("x-content-type-options")).toBe("nosniff");
    expect(headers.get("content-security-policy")).toBe(
      "frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
    );
  }),
);

it.effect("ルートが自分で付けたヘッダーは上書きしない", () =>
  Effect.gen(function* own() {
    const headers = yield* headersOf("/own");
    expect(headers.get("content-security-policy")).toBe(OWN_POLICY);
    expect(headers.get("x-frame-options")).toBe("DENY");
  }),
);
