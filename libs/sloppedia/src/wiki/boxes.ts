import { Heading } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { randomOf, recentOf } from "#/article/index.ts";
import type { Article, WikiCategory } from "#/article/index.ts";
import { messages, targets } from "#/config/index.ts";

import { WikiLink } from "./wiki-link.ts";
import type { WikiView } from "./wiki-view.ts";

/** @stability experimental */
export type Listed<Msg> = WikiView<Msg> & Readonly<{ articles: readonly Article[] }>;

/** @hime5 sloppedia.boxes.list-class */
const LIST_CLASS = "flex list-disc flex-col gap-1 ps-5 text-sm";

const articleItems = <Msg>(
  { html, config }: WikiView<Msg>,
  articles: readonly Article[],
): View.Children<Msg, never> =>
  pipe(
    articles,
    Arr.map(({ slug, title }) =>
      html.li
        .key(slug)
        .children(
          WikiLink({ html, config, target: targets.article(slug), children: [verbatim(title)] }),
        ),
    ),
  );

const mainBox = <Msg>(
  html: Html.H<Msg>,
  title: string,
  children: View.Children<Msg, never>,
): HtmlElement<Msg, "section"> =>
  html.section
    .class("border-wiki-divider min-w-0 border")
    .children(
      html.h2
        .class("bg-wiki-chrome border-wiki-divider border-b px-3 py-1 font-serif text-lg")
        .children(title),
      html.div.class("p-3").children(...children),
    );

const listBox = <Msg>(
  { html, config }: WikiView<Msg>,
  title: string,
  articles: readonly Article[],
): HtmlElement<Msg, "section"> => {
  const list = html.ul.class(LIST_CLASS).children(articleItems({ html, config }, articles));
  return mainBox(html, title, [list]);
};

/** @stability experimental */
export const RecentBox = <Msg>({
  html,
  config,
  articles,
}: Listed<Msg>): HtmlElement<Msg, "section"> =>
  listBox({ html, config }, messages.text("recent"), recentOf(articles));

/** @stability experimental */
export const RandomBox = <Msg>({
  html,
  config,
  articles,
}: Listed<Msg>): HtmlElement<Msg, "section"> =>
  listBox({ html, config }, messages.text("random"), randomOf(articles));

/** @stability experimental */
export const CategorySection = <Msg>({
  html,
  config,
  category,
}: WikiView<Msg> & Readonly<{ category: WikiCategory<Article> }>): HtmlElement<Msg, "section"> =>
  html.section
    .key(category.name)
    .class("min-w-0 scroll-mt-4")
    .attrs({ id: category.name })
    .children(
      Heading({
        html,
        variant: "ruled",
        count: messages.text("count", { count: category.articles.length }),
        children: [verbatim(category.name)],
      }),
      html.ul
        .class("mt-2 flex list-disc flex-col gap-1 ps-5 text-sm")
        .children(articleItems({ html, config }, category.articles)),
    );
