import { HtmlHead } from "@effect/ui/html";
import { metaOf, pageHead } from "@masseater.dev/effect-ui";
import { ogImageMeta } from "@masseater.dev/og-card/head";
import type { Article } from "@masseater.dev/sloppedia";
import { Array as Arr } from "effect";

import { site } from "#/shared/config/index.ts";
import { wiki } from "#/shared/wiki/index.ts";

const SITE = { name: site.name, url: site.url, titleSeparator: " - " } as const;

/** @stability experimental */
export const rootHead: readonly HtmlHead.Entry[] = [
  HtmlHead.lang("ja"),
  HtmlHead.meta({ name: "color-scheme", content: "light" }),
  HtmlHead.meta({ name: "robots", content: "noindex" }),
  HtmlHead.meta({ property: "og:site_name", content: site.name }),
  HtmlHead.link({ rel: "icon", href: "/favicon.ico", sizes: "32x32" }),
  HtmlHead.link({ rel: "icon", href: "/icon.svg", type: "image/svg+xml" }),
  ...Arr.flatMap(ogImageMeta({ siteUrl: site.url, alt: site.name }), metaOf),
];

/** @stability experimental */
export const mainHead: readonly HtmlHead.Entry[] = pageHead({
  site: SITE,
  title: wiki.labels.mainPage,
  description: wiki.tagline,
  path: "/",
  type: "website",
  extra: [],
});

/** @stability experimental */
export const categoriesHead: readonly HtmlHead.Entry[] = pageHead({
  site: SITE,
  title: wiki.labels.categories,
  description: "Sloppedia の記事をカテゴリごとに並べた一覧",
  path: "/categories",
  type: "website",
  extra: [],
});

/** @stability experimental */
export const notFoundHead: readonly HtmlHead.Entry[] = pageHead({
  site: SITE,
  title: "Not Found",
  description: site.description,
  path: "/404",
  type: "website",
  extra: [],
});

/** @stability experimental */
export const articleHead = (article: Article): readonly HtmlHead.Entry[] =>
  pageHead({
    site: SITE,
    title: article.title,
    description: article.description,
    path: `/${article.slug}`,
    type: "article",
    extra: [
      HtmlHead.meta({ property: "article:published_time", content: article.date }),
      HtmlHead.meta({ property: "article:modified_time", content: article.updated }),
    ],
  });
