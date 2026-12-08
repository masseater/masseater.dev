import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { sectionPath } from "#/shared/config/index.ts";
import { categoryMeta } from "#/shared/entry/index.ts";
import type { Entry } from "#/shared/entry/index.ts";

import { EntryProse } from "./entry-prose.ts";

/** @hime5 portfolio.feed-entry-page.author-label */
const AUTHOR_LABEL = "AI（Claude）が書いた文章";

/** @stability experimental */
export const FeedEntryPage = <Msg>({
  html,
  entry,
  star,
}: Readonly<{ html: Html.H<Msg>; entry: Entry; star: View.Content<Msg> }>): HtmlElement<
  Msg,
  "article"
> => {
  const { title } = categoryMeta[entry.category];
  const back = html.a.attr("href", sectionPath(entry.category)).children(`← ${title}`);
  return html.article
    .class("mx-auto flex w-full max-w-2xl flex-col gap-8")
    .children(
      html.div
        .class(
          "border-foreground/40 font-display flex items-center justify-between gap-4 border px-3 py-2 text-xs tracking-widest",
        )
        .children(
          html.span.children(`${title}　${AUTHOR_LABEL}`),
          html.time.attr("datetime", entry.date).children(entry.date),
        ),
      html.h1
        .class("font-display text-4xl leading-tight font-light text-balance sm:text-5xl")
        .children(entry.title),
      EntryProse({ html, entry }),
      html.footer
        .class(
          "border-foreground/10 text-foreground/60 font-display flex items-center justify-between border-t pt-4 text-xs tracking-widest",
        )
        .children(back, star),
    );
};
