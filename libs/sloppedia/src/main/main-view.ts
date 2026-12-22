import { Grid, Heading, Surface, tones, Main } from "@r_masseater/plover/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { RandomBox, RecentBox } from "#/wiki/index.ts";
import type { Listed } from "#/wiki/index.ts";

/** @stability experimental */
export const MainView = <Msg>({
  html,
  config,
  articles,
}: Listed<Msg>): ReturnType<Html.H<Msg>["main"]["attr"]> => {
  const welcome = messages.text("welcome", { name: config.name });
  return Main(html, { width: "xl", padding: "md" }).children(
    Surface(html.section, { tone: tones().secondary, padding: "lg" }).children(
      Heading(html, { level: 1 }).children(welcome),
    ),
    Grid(html.div, { columns: 2, gap: "md" }).children(
      RecentBox({ html, config, articles }),
      RandomBox({ html, config, articles }),
    ),
  );
};
