import { HtmlHead } from "@effect/ui/html";
import type { PageHead } from "@masseater.dev/plover";
import type { Article } from "@masseater.dev/sloppedia";
import { Option } from "effect";

import { articleNamed } from "#/entities/article/index.ts";
import { slugOf } from "#/pages/wiki/ui/wiki-page.ts";
import { AppRoute, site } from "#/shared/config/index.ts";
import { wiki } from "#/shared/wiki/index.ts";

/** @stability experimental */
export const mainHead: PageHead = { title: wiki.labels.mainPage, description: wiki.tagline };

/** @stability experimental */
export const categoriesHead: PageHead = {
  title: wiki.labels.categories,
  description: "Sloppedia の記事をカテゴリごとに並べた一覧",
};

/** @stability experimental */
export const notFoundHead: PageHead = {
  title: "ページが見つからない",
  description: site.description,
};

/** @stability experimental */
export const articleHead = (article: Article): PageHead => ({
  title: article.title,
  description: article.description,
});

/** @stability experimental */
export const articleTimes = (route: typeof AppRoute.Type): readonly HtmlHead.Entry[] =>
  slugOf(route).pipe(
    Option.flatMap(articleNamed),
    Option.match({
      onNone: () => [],
      onSome: ({ date, updated }) => [
        HtmlHead.meta({ property: "og:type", content: "article" }),
        HtmlHead.meta({ property: "article:published_time", content: date }),
        HtmlHead.meta({ property: "article:modified_time", content: updated }),
      ],
    }),
  );

/** @stability experimental */
export const wikiHead = (route: typeof AppRoute.Type): PageHead =>
  AppRoute.match(route, {
    Main: () => mainHead,
    Categories: () => categoriesHead,
    Article: ({ params }) =>
      Option.match(articleNamed(params.slug), { onNone: () => notFoundHead, onSome: articleHead }),
    Unknown: () => notFoundHead,
  });
