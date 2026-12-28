import { expect, it } from "@effect/vitest";

import { authInfoOf, clientOf, principalOf } from "./caller.ts";
import type { CallContext } from "./caller.ts";

/** @hime5 mcp-tool-call.caller.test.owner */
const OWNER = "owner@example.com";

/** @hime5 mcp-tool-call.caller.test.portal */
const PORTAL = "Cloudflare-MCP-Portal";

const contextOf = (
  claims: Readonly<Record<string, unknown>>,
  headers: HeadersInit,
): CallContext => ({
  http: { authInfo: authInfoOf({ claims, headers: new Headers(headers) }) },
});

it("ポータルが転送したクライアント名と Access が確かめたメールを分けて返す", () => {
  const ctx = contextOf(
    { email: OWNER, sub: "s" },
    { "user-agent": PORTAL, "x-forwarded-user-agent": "claude-code" },
  );

  expect({ client: clientOf(ctx), principal: principalOf(ctx) }).toStrictEqual({
    client: "claude-code",
    principal: OWNER,
  });
});

it("サービストークンの呼び出しはクライアント ID を確かめた送信者にする", () => {
  const ctx = contextOf({ common_name: "abc.access", sub: "" }, { "user-agent": "curl/8" });

  expect({ client: clientOf(ctx), principal: principalOf(ctx) }).toStrictEqual({
    client: "curl/8",
    principal: "abc.access",
  });
});

it("ポータルを通らない呼び出しは User-Agent をクライアント名にする", () => {
  expect(clientOf(contextOf({ email: OWNER }, { "user-agent": PORTAL }))).toBe(PORTAL);
});

it("認証情報のない呼び出しは unknown を返す", () => {
  expect({ client: clientOf({}), principal: principalOf({}) }).toStrictEqual({
    client: "unknown",
    principal: "unknown",
  });
});
