import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import type { Article, Heading } from "#/entities/article/index.ts";
import type { SloppediaConfig } from "#/shared/config/index.ts";
import { ArticleMain, SideToc } from "#/widgets/wiki/index.ts";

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
      SideToc({ html, label: config.labels.toc, headings }),
      ArticleMain({ html, config, article, headings, body }),
    );
