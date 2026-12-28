import { Effect } from "effect";
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing";
import { expect, test } from "vite-plus/test";

import { KeywordInput } from "./keyword-input.ts";

/** @hime5 portal.ui.keyword-input.test.searched */
const SEARCHED = { label: "検索", given: "ボカロ" };

/** @hime5 portal.ui.keyword-input.test.typed */
const TYPED = "作曲";

test("the search box starts with the searched keyword and keeps what is typed", () =>
  Effect.gen(function* typed() {
    const scene = yield* HtmlScene.make(KeywordInput, SEARCHED);
    const field = HtmlLocator.label(SEARCHED.label);

    const given = HtmlLocator.value(scene.get(field));
    scene.type(field, TYPED);

    expect([given, HtmlLocator.value(scene.get(field))]).toStrictEqual([SEARCHED.given, TYPED]);
  }).pipe(Effect.scoped, Effect.runPromise));
