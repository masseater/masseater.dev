import { Effect, Schema } from "effect";
import { Html, HtmlServer } from "effect/ui/html";
import { expect, test } from "vite-plus/test";

import { WikiLink } from "./wiki-link.ts";

/** @hime5 sloppedia.wiki-link.test.label */
const LABEL = "文言";

const rendered = (props: Readonly<{ slug: string; hash?: string }>): Effect.Effect<string> => {
  const Page = Html.component({
    name: "Page",
    props: Schema.Struct({}),
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: {},
    view: (html) => html.div.children(...WikiLink({ ...props, children: LABEL })(html)),
  });
  return HtmlServer.renderToHtml(Page, {}).pipe(Effect.map(({ html }) => html));
};

test("ある記事へはリンクする", () =>
  Effect.gen(function* linked() {
    const html = yield* rendered({ slug: "piper" });

    expect(html).toContain('<a data-link href="/sloppedia/piper" data-tone="primary">文言</a>');
  }).pipe(Effect.runPromise));

test("見出しを渡すと、その見出しへリンクする", () =>
  Effect.gen(function* anchored() {
    const html = yield* rendered({ slug: "piper", hash: "概要" });

    expect(html).toContain(
      '<a data-link href="/sloppedia/piper#概要" data-tone="primary">文言</a>',
    );
  }).pipe(Effect.runPromise));

test("まだ無い記事はリンクにせず赤字で示す", () =>
  Effect.gen(function* missing() {
    const html = yield* rendered({ slug: "not-written-yet" });

    expect(html).toContain(
      '<span data-text data-tone="destructive" title="未作成の記事">文言</span>',
    );
  }).pipe(Effect.runPromise));
