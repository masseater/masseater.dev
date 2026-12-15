import { Page, Split } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { Article, Heading } from "#/article/index.ts";
import { messages } from "#/config/index.ts";
import type { SloppediaConfig } from "#/config/index.ts";
import { ArticleMain, SideToc } from "#/wiki/index.ts";

/** @stability experimental */
export const ArticleView = <Msg>({
  html,
  config,
  article,
  headings,
  body,
}: Readonly<{
  html: Html.H<Msg>;
  config: SloppediaConfig;
  article: Article;
  headings: readonly Heading[];
  body: View.Children<Msg, never>;
}>): HtmlElement<Msg, "main"> => {
  const toc = SideToc({ html, label: messages.text("toc"), headings });
  return Page(html.main, { width: "xl", padding: "md" }).children(
    Split(html.div, { side: "start", width: "sm" }).children(
      toc,
      ArticleMain({ html, config, article, body }),
    ),
  );
};
