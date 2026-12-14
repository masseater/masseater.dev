import { Grid, Heading, Page, Surface } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import type { Article } from "#/article/index.ts";
import { messages } from "#/config/index.ts";
import type { SloppediaConfig } from "#/config/index.ts";
import { RandomBox, RecentBox } from "#/wiki/index.ts";

/** @stability experimental */
export const MainView = <Msg>({
  html,
  config,
  articles,
}: Readonly<{
  html: Html.H<Msg>;
  config: SloppediaConfig;
  articles: readonly Article[];
}>): HtmlElement<Msg, "main"> =>
  Page(html.main, { width: "xl", padding: "md" }).children(
    Surface(html.section, { tone: "secondary", padding: "lg" }).children(
      Heading(html, { level: 1 }).children(messages.text("welcome", { name: config.name })),
    ),
    Grid(html.div, { columns: 2, gap: "md" }).children(
      RecentBox({ html, config, articles }),
      RandomBox({ html, config, articles }),
    ),
  );
