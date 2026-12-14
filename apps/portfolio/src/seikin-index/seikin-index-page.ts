import { verbatim } from "@masseater.dev/plover";
import { Cluster, Heading, Link, Page, Section, Stack, Text } from "@masseater.dev/plover/ui";
import type { HeadingElement, HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe, Schema } from "effect";
import { Html } from "effect/ui/html";

import { DanceCredit } from "#/dance-stage/index.ts";
import { messages } from "#/messages.ts";
import { groupsOf } from "#/seikin-index/groups.ts";
import type { Group } from "#/seikin-index/groups.ts";
import { articleTitles, articles, blogPath, techniquePath } from "#/technique/index.ts";
import type { Article, Technique } from "#/technique/index.ts";

const TechniqueItem = <Msg>({
  html,
  technique,
}: Readonly<{ html: Html.H<Msg>; technique: Technique }>): HtmlElement<Msg, "li"> =>
  html.li
    .key(technique.slug)
    .children(
      Link(html, { href: techniquePath(technique.slug), quiet: true }).children(
        verbatim(technique.name),
      ),
    );

const TechniqueGroup = <Msg>({
  html,
  group,
}: Readonly<{ html: Html.H<Msg>; group: Group }>): HtmlElement<Msg, "div"> =>
  Stack(html.div.key(group.name), { gap: "sm" }).children(
    Text<HeadingElement<Msg>>(Heading(html, { level: 3, size: "xs" }), { quiet: true }).children(
      verbatim(group.name),
    ),
    Cluster(html.ul, { gap: "md" }).children(
      pipe(
        group.techniques,
        Arr.map((technique) => TechniqueItem({ html, technique })),
      ),
    ),
  );

const ArticleSection = <Msg>({
  html,
  article,
}: Readonly<{ html: Html.H<Msg>; article: Article }>): HtmlElement<Msg, "section"> =>
  Section(html.section.key(article), { gap: "lg" }).children(
    Heading(html, { level: 2, size: "lg" }).children(
      Link(html, { href: blogPath(article), quiet: true }).children(
        verbatim(articleTitles[article]),
      ),
    ),
    ...pipe(
      groupsOf(article),
      Arr.map((group) => TechniqueGroup({ html, group })),
    ),
  );

const seikinIndexView = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  Page(html.div, { width: "lg", gap: "xl" }).children(
    Stack(html.header, { gap: "md" }).children(
      Heading(html, { level: 1, size: "xl" }).children(messages.text("collectionTitle")),
      DanceCredit(html),
    ),
    ...pipe(
      articles,
      Arr.map((article) => ArticleSection({ html, article })),
    ),
  );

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
