import { evaluate } from "@mdx-js/mdx";
import { Effect, Predicate, Schema, String as Str, pipe } from "effect";
import { Html, HtmlServer } from "effect/ui/html";
import { VFile } from "vfile";
import { expect, test } from "vite-plus/test";

import { Fragment, jsx, jsxs } from "./effect-ui-jsx-runtime.ts";
import { markdownViews } from "./effect-ui.ts";
import type { drawChildren } from "./effect-ui.ts";
import { effectUiMarkdownOptions } from "./vite.ts";

type Drawn = Extract<Parameters<ReturnType<typeof drawChildren>>[0], (...args: never) => unknown>;

/** @hime5 entry-markdown.effect-ui.test.article */
const ARTICLE = `---
title: 記事
---

# 見出し

本文に注釈がある[^1]。

| 左 | 右 |
| :- | -: |
| a | b |

![図](/figure.png)

[^1]: 注釈の**中身**
`;

/** @hime5 entry-markdown.effect-ui.test.shiki-load */
const SHIKI_LOAD = 30_000;

const NOTHING: Drawn = () => [];

const isDrawn = (value: unknown): value is Drawn => Predicate.isFunction(value);

const contentOf = (source: string): Effect.Effect<Drawn> =>
  Effect.gen(function* content() {
    const module = yield* Effect.promise(() =>
      evaluate(new VFile({ path: import.meta.filename, value: source }), {
        ...effectUiMarkdownOptions([]),
        Fragment,
        jsx,
        jsxs,
      }),
    );
    const drawn: unknown = module.default({ components: markdownViews() });
    if (isDrawn(drawn)) {
      return drawn;
    }
    return NOTHING;
  });

const renderedOf = (content: Drawn): Effect.Effect<string> => {
  const Article = Html.component({
    name: "Article",
    props: Schema.Struct({}),
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: {},
    view: (html) => html.article.children(...content(html)),
  });
  return HtmlServer.renderToHtml(Article, {}).pipe(Effect.map(({ html }) => html));
};

test(
  "a Markdown article compiled for Effect UI renders its headings, tables, images and footnote previews",
  () =>
    Effect.gen(function* rendered() {
      const html = yield* Effect.flatMap(contentOf(ARTICLE), renderedOf);

      expect({
        heading: pipe(html, Str.includes('<h1 id="見出し">見出し</h1>')),
        alignedCell: pipe(html, Str.includes('style="text-align:right"')),
        scrollTable:
          /<div(?=[^>]*data-slot="table-container")(?=[^>]*role="group")(?=[^>]*aria-label(?:ledby)?=")(?=[^>]*tabindex="0")[^>]*>/u.test(
            html,
          ),
        lazyImage: /<img[^>]*loading="lazy"/u.test(html),
        footnoteTrigger: /<sup><a[^>]*data-footnote-ref[^>]*>1<\/a>/u.test(html),
        footnotes: pipe(html, Str.includes('<h2 id="footnote-label">出典</h2>')),
        footnoteIds: pipe(html, Str.includes('id="note-fnref-1"')),
        scannerBait: pipe(html, Str.includes("user-content")),
      }).toStrictEqual({
        heading: true,
        alignedCell: true,
        scrollTable: true,
        lazyImage: true,
        footnoteTrigger: true,
        footnotes: true,
        footnoteIds: true,
        scannerBait: false,
      });
    }).pipe(Effect.runPromise),
  SHIKI_LOAD,
);
