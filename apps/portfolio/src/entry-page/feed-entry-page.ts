import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { sectionPath } from "#/config/index.ts";
import { categoryMeta } from "#/entry/index.ts";
import type { Entry } from "#/entry/index.ts";
import { messages } from "#/messages.ts";

import { EntryProse } from "./entry-prose.ts";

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
  const back = html.a
    .attr("href", sectionPath(entry.category))
    .children(messages.text("backTo", { title }));
  const header = messages.text("feedHeader", { title });
  return html.article
    .class("mx-auto flex w-full max-w-2xl flex-col gap-8")
    .children(
      html.div
        .class(
          "border-foreground/40 font-display flex items-center justify-between gap-4 border px-3 py-2 text-xs tracking-widest",
        )
        .children(
          html.span.children(header),
          html.time.attr("datetime", entry.date).children(entry.date),
        ),
      html.h1
        .class("font-display text-4xl leading-tight font-light text-balance sm:text-5xl")
        .children(verbatim(entry.title)),
      EntryProse({ html, entry }),
      html.footer
        .class(
          "border-foreground/10 text-foreground/60 font-display flex items-center justify-between border-t pt-4 text-xs tracking-widest",
        )
        .children(back, star),
    );
};
