import { verbatim } from "@r_masseater/plover";
import type { pages } from "@r_masseater/plover";
import { siteMessages } from "@r_masseater/sloppedia";
import { Option } from "effect";
import { HtmlHead } from "effect/ui/html";

import { articleNamed } from "#/article/index.ts";
import type { Article } from "#/article/index.ts";
import { messages } from "#/messages.ts";

type PageHead = ReturnType<ReturnType<typeof pages>["headOf"]>;

/** @stability experimental */
export const mainHead = (): PageHead => ({
  title: siteMessages().text("mainPage"),
  description: messages.text("tagline"),
});

/** @stability experimental */
export const categoriesHead = (): PageHead => ({
  title: siteMessages().text("categories"),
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
