import type { HtmlElement } from "@masseater.dev/effect-ui";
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
}>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex w-full max-w-7xl gap-8 px-4 py-6")
    .children(
      SideToc({ html, label: messages.text("toc"), headings }),
      ArticleMain({ html, config, article, headings, body }),
    );
