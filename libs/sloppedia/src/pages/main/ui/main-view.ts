import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import type { Article } from "#/entities/article/index.ts";
import type { SloppediaConfig } from "#/shared/config/index.ts";
import { RandomBox, RecentBox } from "#/widgets/wiki/index.ts";

/** @stability experimental */
export const MainView = <Msg>({
  html,
  config,
  articles,
}: Readonly<{
  html: Html.H<Msg>;
  config: SloppediaConfig;
  articles: readonly Article[];
}>): HtmlElement<Msg, "main"> => {
  const welcome = html.h1.class("font-serif text-3xl").children(config.labels.welcome(config.name));
  return html.main
    .class("mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6")
    .children(
      html.section
        .class("bg-wiki-surface border-wiki-divider border px-4 py-6 text-center")
        .children(welcome),
      html.div
        .class("grid items-start gap-6 md:grid-cols-2")
        .children(RecentBox({ html, config, articles }), RandomBox({ html, config, articles })),
    );
};
