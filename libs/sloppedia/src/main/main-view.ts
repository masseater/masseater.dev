import { Grid, Heading, Page, Surface, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";

import { messages } from "#/config/index.ts";
import { RandomBox, RecentBox } from "#/wiki/index.ts";
import type { Listed } from "#/wiki/index.ts";

/** @stability experimental */
export const MainView = <Msg>({
  html,
  config,
  articles,
}: Listed<Msg>): HtmlElement<Msg, "main"> => {
  const welcome = messages.text("welcome", { name: config.name });
  return Page(html.main, { width: "xl", padding: "md" }).children(
    Surface(html.section, { tone: Tone.secondary, padding: "lg" }).children(
      Heading(html, { level: 1 }).children(welcome),
    ),
    Grid(html.div, { columns: 2, gap: "md" }).children(
      RecentBox({ html, config, articles }),
      RandomBox({ html, config, articles }),
    ),
  );
};
