import { Effect, Layer } from "effect";
import { Router } from "effect/ui";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { expect, test } from "vite-plus/test";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { ChangeMemo, ReadMemo, RestoreMemo, RetractMemo } from "#/watashi/index.ts";

import { MemoPage } from "./memo-page.ts";

/** @hime5 portal.memo.memo-page.test.memo */
const MEMO = {
  ref: "portal/typed",
  project: "portal",
  name: "typed",
  description: "読んだ説明",
  content: "読んだ本文",
  evidence: [],
  updatedAt: { date: "2026-12-28", precision: "day" },
};

/** @hime5 portal.memo.memo-page.test.route */
const ROUTE = AppRoute.Memo({ params: { project: MEMO.project, name: MEMO.name } });

/** @hime5 portal.memo.memo-page.test.route-url */
const ROUTE_URL = AppRoute.print(ROUTE);

/** @hime5 portal.memo.memo-page.test.typed */
const TYPED = "打った文字";

/** @hime5 portal.memo.memo-page.test.watashi */
const WATASHI = Layer.mergeAll(
  ReadMemo.toLayer(() => Effect.succeed({ memo: [MEMO], revisions: [] })),
  ChangeMemo.toLayer(() => Effect.never),
  RestoreMemo.toLayer(() => Effect.never),
  RetractMemo.toLayer(() => Effect.never),
);

/** @hime5 portal.memo.memo-page.test.router */
const ROUTER = Router.memory({ routes: AppRoute, url: ROUTE_URL });

/** @hime5 portal.memo.memo-page.test.typed-into */
const typedInto = Effect.gen(function* typedInto() {
  const play = yield* HtmlPlay.make(MemoPage, { route: ROUTE });
  const description = HtmlLocator.label(messages.text("memoArticleDescription"));
  const content = HtmlLocator.label(messages.text("memoArticleContent"));
  const reason = HtmlLocator.label(messages.text("memoArticleReason"));

  yield* play.type(description, TYPED);
  yield* play.type(content, TYPED);
  yield* play.type(reason, TYPED);
  yield* play.expect(description).toHaveValue(TYPED);
  yield* play.expect(content).toHaveValue(TYPED);
  yield* play.expect(reason).toHaveValue(TYPED);
}).pipe(Effect.scoped, Effect.provide([TestHost.layer(), ROUTER, WATASHI]));

test("the memo's fields and the reason to retract it keep what is typed", () =>
  expect(Effect.runPromise(typedInto)).resolves.toBeUndefined());
