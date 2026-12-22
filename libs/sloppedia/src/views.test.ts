import { CurrentLocale, verbatim } from "@r_masseater/plover";
import { Effect, Option, Schema } from "effect";
import type { View } from "effect/ui";
import { Html, HtmlServer } from "effect/ui/html";
import { describe, expect, test } from "vite-plus/test";

import { ArticleView, CategoriesView, WikiLayout, defineSloppedia, githubSource } from "./index.ts";
import type { articleSchema, headingsOf } from "./index.ts";

type Article = ReturnType<typeof articleSchema>["Type"];
type Heading = ReturnType<typeof headingsOf>[number];

/** @hime5 sloppedia.views.test.config */
const config = defineSloppedia({
  name: "Testpedia",
  tagline: () => verbatim("試しの百科事典"),
  basePath: "/wiki",
  home: { label: "トップ", href: "/" },
  ...githubSource({ repository: "https://github.com/example/site", directory: "content" }),
});

/** @hime5 sloppedia.views.test.body */
const BODY = "本文";

/** @hime5 sloppedia.views.test.no-headings */
const NO_HEADINGS: readonly Heading[] = [];

/** @hime5 sloppedia.views.test.article */
const article: Article = {
  slug: "hello",
  title: "ハロー",
  description: "挨拶",
  date: "2026-01-01",
  updated: "2026-01-02",
  tags: ["挨拶"],
  infobox: [{ label: "種類", value: "挨拶" }],
};

/** @hime5 sloppedia.views.test.articles */
const ARTICLES: readonly Article[] = [article];

const rendered = (
  view: (html: Html.H<never>) => View.Children<never, never>,
): Effect.Effect<string> => {
  const Page = Html.component({
    name: "Page",
    props: Schema.Struct({}),
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: {},
    view: (html) => html.div.children(...view(html)),
  });
  return HtmlServer.renderToHtml(Page, {}).pipe(
    Effect.map(({ html }) => html),
    Effect.provideService(CurrentLocale, Option.some("ja")),
  );
};

describe("views", () => {
  test("レイアウトは basePath とホームへのリンクを持つ", () =>
    Effect.gen(function* layout() {
      const html = yield* rendered((view) => [
        WikiLayout({ html: view, config, children: [BODY] }),
      ]);

      expect(html).toContain('href="/wiki/"');
      expect(html).toContain('href="/"');
      expect(html).toContain("Testpedia の案内");
    }).pipe(Effect.runPromise));

  test("記事は本文・Infobox・カテゴリ・ソースへのリンクを出す", () =>
    Effect.gen(function* page() {
      const html = yield* rendered((view) => [
        ArticleView({
          html: view,
          config,
          article,
          headings: NO_HEADINGS,
          body: [view.p.children(BODY)],
        }),
      ]);

      expect(html).toContain("<p>本文</p>");
      expect(html).toContain("<caption");
      expect(html).toContain(`href="/wiki/categories#${encodeURIComponent("挨拶")}"`);
      expect(html).toContain('href="https://github.com/example/site/blob/main/content/hello.md"');
      expect(html).toContain("2026年1月2日");
    }).pipe(Effect.runPromise));

  test("カテゴリ一覧はタグごとに記事を並べる", () =>
    Effect.gen(function* categories() {
      const html = yield* rendered((view) => [
        CategoriesView({ html: view, config, articles: ARTICLES }),
      ]);

      expect(html).toContain('id="挨拶"');
      expect(html).toContain("1 本");
      expect(html).toContain('href="/wiki/hello"');
    }).pipe(Effect.runPromise));
});
