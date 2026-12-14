import { Grid, Heading, Page } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { categoriesOf } from "#/article/index.ts";
import type { Article } from "#/article/index.ts";
import { messages } from "#/config/index.ts";
import type { SloppediaConfig } from "#/config/index.ts";
import { CategorySection } from "#/wiki/index.ts";

/** @stability experimental */
export const CategoriesView = <Msg>({
  html,
  config,
  articles,
}: Readonly<{
  html: Html.H<Msg>;
  config: SloppediaConfig;
  articles: readonly Article[];
}>): HtmlElement<Msg, "main"> =>
  Page(html.main, { width: "xl", padding: "md" }).children(
    Heading(html, { level: 1 }).children(messages.text("categories")),
    Grid(html.div, { min: "md", gap: "lg" }).children(
      pipe(
        categoriesOf(articles),
        Arr.map((category) => CategorySection({ html, config, category })),
      ),
    ),
  );
