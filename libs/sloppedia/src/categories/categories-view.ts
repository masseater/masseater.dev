import { Grid, Heading, Main } from "@r_masseater/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { categoriesOf } from "#/article/index.ts";
import { messages } from "#/config/index.ts";
import { CategorySection } from "#/wiki/index.ts";
import type { Listed } from "#/wiki/index.ts";

/** @stability experimental */
export const CategoriesView = <Msg>({
  html,
  config,
  articles,
}: Listed<Msg>): ReturnType<Html.H<Msg>["main"]["attr"]> => {
  const sections = pipe(
    categoriesOf(articles),
    Arr.map((category) => CategorySection({ html, config, category })),
  );
  return Main(html, { width: "xl", padding: "md" }).children(
    Heading(html, { level: 1 }).children(messages.text("categories")),
    Grid(html.div, { min: "md", gap: "lg" }).children(sections),
  );
};
