import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { registerBrokerTools } from "#/features/broker-credentials/index.ts";
import type { BrokerBindings } from "#/features/broker-credentials/index.ts";

import { callTool } from "./tools.test.support.ts";

/** @hime5 sundries.tools.access-token.test.unused-tailnet */
const unusedTailnet: BrokerBindings["TAILNET"] = {
  join: () => Promise.reject(new Error("unused")),
};

/** @hime5 sundries.tools.access-token.test.unused-git-hub */
const unusedGitHub: BrokerBindings["AGENT_GITHUB"] = {
  token: () => Promise.reject(new Error("unused")),
};

type AccessTokens = BrokerBindings["ACCESS_OAUTH"];

/** @hime5 sundries.tools.access-token.test.site */
const SITE = "personal.masseater.dev";

const tokensAnswering = (answer: Awaited<ReturnType<AccessTokens["token"]>>): AccessTokens => ({
  token: () => Promise.resolve(answer),
});

const callWith = (tokens: AccessTokens, site: string): ReturnType<typeof callTool> =>
  callTool({
    register: registerBrokerTools({
      ACCESS_OAUTH: tokens,
      AGENT_GITHUB: unusedGitHub,
      TAILNET: unusedTailnet,
    }),
    name: "get_access_token",
    arguments: { site },
  });

it.effect("returns an issued token as a successful result", () =>
  Effect.gen(function* issued() {
    const outcome = yield* callWith(
      tokensAnswering({
        status: "ok",
        site: SITE,
        accessToken: "token",
        expiresAt: "2026-11-28T21:00:00.000Z",
      }),
      SITE,
    );

    expect(outcome.isError).toBe(false);
    expect(outcome.text).toContain("token");
  }),
);

it.effect("returns the login url while the owner has not logged in", () =>
  Effect.gen(function* login() {
    const outcome = yield* callWith(
      tokensAnswering({ status: "login", site: SITE, loginUrl: "https://example.test/login" }),
      SITE,
    );

    expect(outcome.isError).toBe(false);
    expect(outcome.text).toContain("https://example.test/login");
  }),
);

it.effect("reports a failed broker as a tool error", () =>
  Effect.gen(function* failed() {
    const outcome = yield* callWith(
      tokensAnswering({ status: "failed", site: SITE, message: "grant expired" }),
      SITE,
    );

    expect(outcome.isError).toBe(true);
    expect(outcome.text).toContain("grant expired");
  }),
);

it.effect("refuses a site that is not one of the owner's", () =>
  Effect.gen(function* unknownSite() {
    const outcome = yield* callWith(
      tokensAnswering({ status: "login", site: SITE, loginUrl: "x" }),
      "example.com",
    );

    expect(outcome.isError).toBe(true);
  }),
);
