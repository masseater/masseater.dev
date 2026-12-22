import { formatDateTime, verbatim } from "@r_masseater/plover";
import { Cluster, Heading, Prose, Stack, Text } from "@r_masseater/plover/ui";
import { DateTime } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { Article } from "#/article/index.ts";
import { messages } from "#/config/index.ts";

import { ArticleTabs, CategoryBox } from "./article-parts.ts";
import { Infobox } from "./infobox.ts";
import type { WikiView } from "./wiki-view.ts";

/** @hime5 sloppedia.article-main.time-zone */
const TIME_ZONE = "UTC";

const UpdatedNote = <Msg>(
  { html }: WikiView<Msg>,
  date: string,
): ReturnType<Html.H<Msg>["p"]["attr"]> => {
  const shown = formatDateTime(DateTime.makeUnsafe(date), {
    timeZone: TIME_ZONE,
    dateStyle: "long",
  });
  return Text(Cluster(html.p, { gap: "xs" }), { size: "xs", quiet: true }).children(
    messages.text("updated"),
    html.time.attrs({ datetime: date }).children(shown),
  );
};

/** @stability experimental */
export const ArticleMain = <Msg>({
  html,
  config,
  article,
  body,
}: WikiView<Msg> &
  Readonly<{
    article: Article;
    body: View.Children<Msg, never>;
  }>): ReturnType<Html.H<Msg>["article"]["attr"]> => {
  const options = { html, config };
  return Stack(html.article, { gap: "md" }).children(
    Heading(html, { level: 1 }).children(verbatim(article.title)),
    ArticleTabs(options, article.slug),
    html.div.children(
      ...Infobox({ html, title: article.title, rows: article.infobox }),
      Prose(html.div)
        .attr("translate", "no")
        .children(...body),
    ),
    ...CategoryBox(options, article.tags),
    UpdatedNote(options, article.updated),
  );
};
