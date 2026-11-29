import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, DateTime, Option, pipe } from "effect";

import type { Article, Heading } from "#/entities/article/index.ts";
import { targets } from "#/shared/config/index.ts";

import { Infobox } from "./infobox.ts";
import { InlineToc } from "./toc.ts";
import { WikiLink } from "./wiki-link.ts";
import type { WikiView } from "./wiki-view.ts";

const tabLink = <Msg>(
  html: Html.H<Msg>,
  slug: string,
  [hrefOf, label]: readonly [Option.Option<(slug: string) => string>, string],
): View.Children<Msg, never> =>
  pipe(
    hrefOf,
    Option.map((href) =>
      html.a
        .class("text-wiki-link px-2 py-1 hover:underline")
        .attrs({ href: href(slug), rel: "noreferrer", target: "_blank" })
        .children(label),
    ),
    Option.toArray,
  );

const ArticleTabs = <Msg>({ html, config }: WikiView<Msg>, slug: string): HtmlElement<Msg, "div"> =>
  html.div
    .class("border-wiki-divider flex flex-wrap items-end justify-between gap-2 border-b text-sm")
    .children(
      html.span
        .class("border-wiki-text text-wiki-text border-b-2 px-2 py-1")
        .children(config.labels.article),
      html.div
        .class("flex flex-wrap")
        .children(
          ...tabLink(html, slug, [config.sourceOf, config.labels.source]),
          ...tabLink(html, slug, [config.historyOf, config.labels.history]),
        ),
    );

const categoryItem = <Msg>({ html, config }: WikiView<Msg>, tag: string): HtmlElement<Msg, "li"> =>
  html.li
    .key(tag)
    .class("border-wiki-divider border-s px-2 first:border-s-0 first:ps-0")
    .children(WikiLink({ html, config, target: targets.category(tag), children: [tag] }));

const CategoryBox = <Msg>(
  options: WikiView<Msg>,
  tags: readonly string[],
): View.Children<Msg, never> => {
  const { html, config } = options;
  return pipe(
    Arr.of(tags),
    Arr.filter(Arr.isReadonlyArrayNonEmpty),
    Arr.map((found) => {
      const items = pipe(
        found,
        Arr.map((tag) => categoryItem(options, tag)),
      );
      return html.nav
        .class("bg-wiki-surface border-wiki-border mt-8 flex flex-wrap gap-x-2 border p-2 text-sm")
        .attrs({ "aria-label": config.labels.category })
        .children(
          WikiLink({
            html,
            config,
            target: targets.categories,
            children: [config.labels.category],
          }),
          html.ul.class("flex flex-wrap").children(items),
        );
    }),
  );
};

const UpdatedNote = <Msg>({ html, config }: WikiView<Msg>, date: string): HtmlElement<Msg, "p"> => {
  const shown = DateTime.formatUtc(DateTime.makeUnsafe(date), {
    locale: config.locale,
    dateStyle: "long",
  });
  return html.p
    .class("text-wiki-subtle mt-4 flex gap-1 text-xs")
    .children(config.labels.updated, html.time.attrs({ datetime: date }).children(shown));
};

/** @stability experimental */
export const ArticleMain = <Msg>({
  html,
  config,
  article,
  headings,
  body,
}: WikiView<Msg> &
  Readonly<{
    article: Article;
    headings: readonly Heading[];
    body: View.Children<Msg, never>;
  }>): HtmlElement<Msg, "article"> => {
  const options = { html, config };
  return html.article
    .class("min-w-0 flex-1")
    .children(
      html.h1
        .class("border-wiki-border border-b pb-1 font-serif text-3xl break-words")
        .children(article.title),
      ArticleTabs(options, article.slug),
      ...InlineToc({ html, label: config.labels.toc, headings }),
      html.div
        .class("mt-4 flow-root")
        .children(
          ...Infobox({ html, title: article.title, rows: article.infobox }),
          html.div.class("wiki-prose").children(...body),
        ),
      ...CategoryBox(options, article.tags),
      UpdatedNote(options, article.updated),
    );
};
