import { Effect, Layer, Redacted, Ref } from "effect";
import { Router } from "effect/ui";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { expect, test } from "vite-plus/test";

import { messages } from "#/config/index.ts";
import {
  ReadAgentToken,
  ReadClaudeAccounts,
  ReadCredentials,
  RegisterClaudeRoutine,
} from "#/credential/index.ts";
import { AppRoute } from "#/routes/index.ts";

import { CredentialsPage } from "./credentials-page.ts";

/** @hime5 portal.credentials-page.test.route */
const ROUTE = AppRoute.Credentials();

/** @hime5 portal.credentials-page.test.typed */
const TYPED = { account: "second", triggerId: "trig_01Typed", token: "typed token" } as const;

/** @hime5 portal.credentials-page.test.router */
const ROUTER = Router.memory({ routes: AppRoute, url: AppRoute.print(ROUTE) });

/** @hime5 portal.credentials-page.test.registered */
const registered = Effect.gen(function* registered() {
  const sent = yield* Ref.make<readonly string[]>([]);
  const services = Layer.mergeAll(
    ReadCredentials.toLayer(() => Effect.succeed([])),
    ReadAgentToken.toLayer(() => Effect.succeed({ clientId: "", clientSecret: "" })),
    ReadClaudeAccounts.toLayer(() => Effect.succeed(["first"])),
    RegisterClaudeRoutine.toLayer(({ account, triggerId, token }) =>
      Ref.set(sent, [account, triggerId, Redacted.value(token)]).pipe(Effect.as(true)),
    ),
  );
  const token = HtmlLocator.label(messages.text("claudeToken"));
  yield* Effect.gen(function* fill() {
    const play = yield* HtmlPlay.make(CredentialsPage, { route: ROUTE });
    yield* play.type(HtmlLocator.label(messages.text("claudeAccount")), TYPED.account);
    yield* play.type(HtmlLocator.label(messages.text("claudeTrigger")), TYPED.triggerId);
    yield* play.type(token, TYPED.token);
    yield* play.click(HtmlLocator.role("button", { name: messages.text("claudeRegister") }));
    yield* play.expect(token).toHaveValue("");
  }).pipe(Effect.scoped, Effect.provide([TestHost.layer(), ROUTER, services]));
  return yield* Ref.get(sent);
});

test("the form sends the routine and forgets its token", () =>
  expect(Effect.runPromise(registered)).resolves.toStrictEqual([
    TYPED.account,
    TYPED.triggerId,
    TYPED.token,
  ]));
