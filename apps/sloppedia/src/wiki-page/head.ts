import { verbatim } from "@r_masseater/plover";
import type { pages } from "@r_masseater/plover";
import { Option } from "effect";

import { articleNamed } from "#/article/index.ts";
import type { Article } from "#/article/index.ts";
import { messages } from "#/messages.ts";

type PageHead = ReturnType<ReturnType<typeof pages>["headOf"]>;

/** @stability experimental */
export const mainHead = (): PageHead => ({
  title: messages.text("mainPage"),
  description: messages.text("tagline"),
});

/** @stability experimental */
export const categoriesHead = (): PageHead => ({
  title: messages.text("categories"),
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
export const articlePageHead = (slug: string): PageHead =>
  Option.match(articleNamed(slug), { onNone: notFoundHead, onSome: articleHead });
