import { verbatim } from "@r_masseater/plover";
import { Badge, Cluster, Heading, List, Section, Surface, Text } from "@r_masseater/plover/ui";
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

const articleList = <Msg>(
  { html, config }: WikiView<Msg>,
  articles: readonly Article[],
): ReturnType<Html.H<Msg>["ul"]["attr"]> =>
  Text(List(html.ul, { marker: "disc" }), { size: "sm" }).children(
    pipe(
      articles,
      Arr.map(({ slug, title }) =>
        html.li
          .key(slug)
          .children(
            WikiLink({ html, config, target: targets.article(slug), children: [verbatim(title)] }),
          ),
      ),
    ),
  );

const mainBox = <Msg>(
  html: Html.H<Msg>,
  title: string,
  children: View.Children<Msg, never>,
): ReturnType<Html.H<Msg>["section"]["attr"]> =>
  Surface(html.section, { padding: "md", gap: "sm" }).children(
    Heading(html, { level: 2, size: "sm" }).children(title),
    ...children,
  );

const listBox = <Msg>(
  options: WikiView<Msg>,
  title: string,
  articles: readonly Article[],
): ReturnType<Html.H<Msg>["section"]["attr"]> =>
  mainBox(options.html, title, [articleList(options, articles)]);

/** @stability experimental */
export const RecentBox = <Msg>({
  html,
  config,
  articles,
}: Listed<Msg>): ReturnType<Html.H<Msg>["section"]["attr"]> =>
  listBox({ html, config }, messages.text("recent"), recentOf(articles));

/** @stability experimental */
export const RandomBox = <Msg>({
  html,
  config,
  articles,
}: Listed<Msg>): ReturnType<Html.H<Msg>["section"]["attr"]> =>
  listBox({ html, config }, messages.text("random"), randomOf(articles));

/** @stability experimental */
export const CategorySection = <Msg>({
  html,
  config,
  category,
}: WikiView<Msg> & Readonly<{ category: WikiCategory<Article> }>): ReturnType<
  Html.H<Msg>["section"]["attr"]
> => {
  const count = messages.text("count", { count: category.articles.length });
  const title = Heading(html, { level: 2, size: "sm" }).children(verbatim(category.name));
  return Section(html.section.key(category.name), { gap: "sm" })
    .attrs({ id: category.name })
    .children(
      Cluster(html.div, { align: "baseline" }).children(title, Badge(html.span).children(count)),
      articleList({ html, config }, category.articles),
    );
};
