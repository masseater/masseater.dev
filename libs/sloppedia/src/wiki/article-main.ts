import type { HtmlElement } from "@masseater.dev/effect-ui";
import { formatDateTime, verbatim } from "@masseater.dev/plover";
import { DateTime } from "effect";
import type { View } from "effect/ui";

import type { Article, Heading } from "#/article/index.ts";
import { messages } from "#/config/index.ts";

import { ArticleTabs, CategoryBox } from "./article-parts.ts";
import { Infobox } from "./infobox.ts";
import { InlineToc } from "./toc.ts";
import type { WikiView } from "./wiki-view.ts";

/** @hime5 sloppedia.article-main.time-zone */
const TIME_ZONE = "UTC";

const UpdatedNote = <Msg>({ html }: WikiView<Msg>, date: string): HtmlElement<Msg, "p"> => {
  const shown = formatDateTime(DateTime.makeUnsafe(date), {
    timeZone: TIME_ZONE,
    dateStyle: "long",
  });
  return html.p
    .class("text-wiki-subtle mt-4 flex gap-1 text-xs")
    .children(messages.text("updated"), html.time.attrs({ datetime: date }).children(shown));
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
  return html.article.class("min-w-0 flex-1").children(
    html.h1
      .class("border-wiki-border border-b pb-1 font-serif text-3xl break-words")
      .children(verbatim(article.title)),
    ArticleTabs(options, article.slug),
    ...InlineToc({ html, label: messages.text("toc"), headings }),
    html.div.class("mt-4 flow-root").children(
      ...Infobox({ html, title: article.title, rows: article.infobox }),
      html.div
        .class("wiki-prose")
        .attr("translate", "no")
        .children(...body),
    ),
    ...CategoryBox(options, article.tags),
    UpdatedNote(options, article.updated),
  );
};
