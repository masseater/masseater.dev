import { Grid, Heading, Page } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";

import { categoriesOf } from "#/article/index.ts";
import { messages } from "#/config/index.ts";
import { CategorySection } from "#/wiki/index.ts";
import type { Listed } from "#/wiki/index.ts";

/** @stability experimental */
export const CategoriesView = <Msg>({
  html,
  config,
  articles,
}: Listed<Msg>): HtmlElement<Msg, "main"> => {
  const sections = pipe(
    categoriesOf(articles),
    Arr.map((category) => CategorySection({ html, config, category })),
  );
  return Page(html.main, { width: "xl", padding: "md" }).children(
    Heading(html, { level: 1 }).children(messages.text("categories")),
    Grid(html.div, { min: "md", gap: "lg" }).children(sections),
  );
};
