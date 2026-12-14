import { verbatim } from "@masseater.dev/plover";
import type { PageHead } from "@masseater.dev/plover";
import { messages as wikiMessages } from "@masseater.dev/sloppedia";
import type { Article } from "@masseater.dev/sloppedia";
import { Option } from "effect";
import { HtmlHead } from "effect/ui/html";

import { articleNamed } from "#/article/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const mainHead = (): PageHead => ({
  title: wikiMessages.text("mainPage"),
  description: messages.text("tagline"),
});

/** @stability experimental */
export const categoriesHead = (): PageHead => ({
  title: wikiMessages.text("categories"),
  description: messages.text("categoriesDescription"),
});

/** @stability experimental */
export const notFoundHead = (): PageHead => ({
  title: messages.text("notFound"),
  description: messages.text("description"),
});

/** @stability experimental */
export const articleHead = (article: Article): PageHead => ({
  title: verbatim(article.title),
  description: verbatim(article.description),
});

/** @stability experimental */
export const articleTimes = (slug: string): readonly HtmlHead.Entry[] =>
  articleNamed(slug).pipe(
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
export const articlePageHead = (slug: string): PageHead =>
  Option.match(articleNamed(slug), { onNone: notFoundHead, onSome: articleHead });
