import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { categoriesOf } from "#/article/index.ts";
import type { Article } from "#/article/index.ts";
import { messages } from "#/config/index.ts";
import type { SloppediaConfig } from "#/config/index.ts";
import { CategorySection } from "#/wiki/index.ts";

/** @stability experimental */
export const CategoriesView = <Msg>({
  html,
  config,
  articles,
}: Readonly<{
  html: Html.H<Msg>;
  config: SloppediaConfig;
  articles: readonly Article[];
}>): HtmlElement<Msg, "main"> => {
  const sections = pipe(
    categoriesOf(articles),
    Arr.map((category) => CategorySection({ html, config, category })),
  );
  return html.main
    .class("mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6")
    .children(
      html.h1
        .class("border-wiki-border border-b pb-1 font-serif text-3xl")
        .children(messages.text("categories")),
      html.div.class("grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3").children(sections),
    );
};
