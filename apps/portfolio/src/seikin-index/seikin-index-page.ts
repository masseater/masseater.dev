import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, pipe, Schema } from "effect";
import { Html } from "effect/ui/html";

import { DanceCredit } from "#/dance-stage/index.ts";
import { messages } from "#/messages.ts";
import { groupsOf } from "#/seikin-index/groups.ts";
import type { Group } from "#/seikin-index/groups.ts";
import { articleTitles, articles, blogPath, techniquePath } from "#/technique/index.ts";
import type { Article, Technique } from "#/technique/index.ts";

const ArticleLink = <Msg>({
  html,
  article,
}: Readonly<{ html: Html.H<Msg>; article: Article }>): HtmlElement<Msg, "a"> =>
  html.a
    .class("hover:underline")
    .attr("href", blogPath(article))
    .children(verbatim(articleTitles[article]));

const TechniqueItem = <Msg>({
  html,
  technique,
}: Readonly<{ html: Html.H<Msg>; technique: Technique }>): HtmlElement<Msg, "li"> => {
  const link = html.a
    .class("hover:underline")
    .attr("href", techniquePath(technique.slug))
    .children(verbatim(technique.name));
  return html.li.key(technique.slug).children(link);
};

const TechniqueGroup = <Msg>({
  html,
  group,
}: Readonly<{ html: Html.H<Msg>; group: Group }>): HtmlElement<Msg, "div"> => {
  const items = pipe(
    group.techniques,
    Arr.map((technique) => TechniqueItem({ html, technique })),
  );
  return html.div
    .key(group.name)
    .class("flex flex-col gap-2")
    .children(
      html.h3.class("text-muted-foreground text-sm").children(verbatim(group.name)),
      html.ul.attr("role", "list").class("flex flex-wrap gap-x-4 gap-y-1").children(items),
    );
};

const ArticleSection = <Msg>({
  html,
  article,
}: Readonly<{ html: Html.H<Msg>; article: Article }>): HtmlElement<Msg, "section"> =>
  html.section
    .key(article)
    .class("flex flex-col gap-6")
    .children(
      html.h2.class("font-display text-2xl font-light").children(ArticleLink({ html, article })),
      ...pipe(
        groupsOf(article),
        Arr.map((group) => TechniqueGroup({ html, group })),
      ),
    );

const seikinIndexView = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> => {
  const title = messages.text("collectionTitle");
  return html.div.class("flex w-full max-w-5xl flex-col gap-12").children(
    html.header
      .class("flex flex-col gap-4")
      .children(
        html.h1
          .class("font-display text-4xl leading-tight font-light text-balance sm:text-6xl")
          .children(title),
        DanceCredit(html),
      ),
    ...pipe(
      articles,
      Arr.map((article) => ArticleSection({ html, article })),
    ),
  );
};

/** @stability experimental */
export const SeikinIndexPage = Html.component({
  name: "SeikinIndexPage",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: seikinIndexView,
});
